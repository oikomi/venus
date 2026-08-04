#!/usr/bin/env bash

set -euo pipefail

readonly PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
readonly STOP_TIMEOUT_SECONDS=5
readonly DEV_PORTS=(3001 6039 8081)

declare -a process_ids=()
declare -a foreign_processes=()

add_process_id() {
	local candidate_id="$1"
	local existing_id

	for existing_id in "${process_ids[@]}"; do
		if [[ "$existing_id" == "$candidate_id" ]]; then
			return
		fi
	done

	process_ids+=("$candidate_id")
}

collect_project_process() {
	local process_id="$1"
	local source="$2"
	local process_directory

	if [[ ! "$process_id" =~ ^[0-9]+$ ]]; then
		return
	fi

	process_directory="$(
		lsof -a -p "$process_id" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p' | head -n 1
	)"

	if [[ "$process_directory" == "$PROJECT_DIR" || "$process_directory" == "$PROJECT_DIR/"* ]]; then
		add_process_id "$process_id"
		return
	fi

	foreign_processes+=("$source (PID $process_id, cwd: ${process_directory:-unknown})")
}

collect_processes() {
	local port
	local process_id
	local next_lock="$PROJECT_DIR/apps/web/.next/dev/lock"

	for port in "${DEV_PORTS[@]}"; do
		while IFS= read -r process_id; do
			collect_project_process "$process_id" "port $port"
		done < <(lsof -nP -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)
	done

	if [[ -e "$next_lock" ]]; then
		while IFS= read -r process_id; do
			collect_project_process "$process_id" "Next.js dev lock"
		done < <(lsof -t "$next_lock" 2>/dev/null || true)
	fi
}

stop_processes() {
	local deadline
	local process_id
	local processes_running

	if (( ${#process_ids[@]} == 0 )); then
		return
	fi

	printf 'Stopping Venus dev processes: %s\n' "${process_ids[*]}"
	kill -TERM "${process_ids[@]}" 2>/dev/null || true
	deadline=$((SECONDS + STOP_TIMEOUT_SECONDS))

	while true; do
		processes_running=0
		for process_id in "${process_ids[@]}"; do
			if kill -0 "$process_id" 2>/dev/null; then
				processes_running=1
				break
			fi
		done

		if (( processes_running == 0 )); then
			return
		fi

		if (( SECONDS >= deadline )); then
			printf 'Force stopping unresponsive Venus dev processes.\n'
			kill -KILL "${process_ids[@]}" 2>/dev/null || true
			return
		fi

		sleep 0.2
	done
}

command -v lsof >/dev/null 2>&1 || {
	printf 'restart.sh requires lsof.\n' >&2
	exit 1
}

command -v npm >/dev/null 2>&1 || {
	printf 'restart.sh requires npm.\n' >&2
	exit 1
}

collect_processes

if (( ${#foreign_processes[@]} > 0 )); then
	printf 'Refusing to stop processes outside this repository:\n' >&2
	printf '  %s\n' "${foreign_processes[@]}" >&2
	exit 1
fi

stop_processes

cd "$PROJECT_DIR"
printf 'Starting Venus dev stack...\n'
exec npm run dev
