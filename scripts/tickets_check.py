"""Validate the local ticket files in ``docs/tickets/``.

Tickets are tracer bullets: one vertical slice each, small enough to land alone.
This checker only proves the graph is well-formed — ids contiguous, ``blocks``
edges resolving, no cycles, statuses known. It cannot prove a ticket is good, and
it deliberately does not try: a checker that pretends to judge content gets
satisfied with empty files.
"""

from __future__ import annotations

import re
import sys
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TICKET_DIR = ROOT / "docs" / "tickets"

FILE_RE = re.compile(r"^(?P<num>\d{4})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$")
FRONT_MATTER_RE = re.compile(r"\A---\n(?P<body>.*?)\n---\n", re.DOTALL)
STATUSES = ("ready", "blocked", "in-progress", "done")


@dataclass(frozen=True, slots=True)
class Ticket:
    number: int
    filename: str
    title: str
    status: str
    blocks: tuple[int, ...]


def _parse_scalar(raw: str) -> str:
    return raw.strip().strip("'\"")


def _parse_list(raw: str) -> tuple[int, ...]:
    raw = raw.strip()
    if not raw or raw in {"[]", "~", "null"}:
        return ()
    body = raw[1:-1] if raw.startswith("[") and raw.endswith("]") else raw
    values = [part.strip() for part in body.split(",") if part.strip()]
    return tuple(int(value) for value in values)


def collect() -> tuple[list[Ticket], list[str]]:
    problems: list[str] = []
    tickets: list[Ticket] = []

    for path in sorted(TICKET_DIR.glob("*.md")):
        if path.name.startswith("_"):
            continue

        name = FILE_RE.match(path.name)
        if not name:
            problems.append(f"{path.name}: filename must be NNNN-kebab-slug.md")
            continue

        text = path.read_text(encoding="utf-8")
        front = FRONT_MATTER_RE.match(text)
        if front is None:
            problems.append(f"{path.name}: missing '---' front matter block")
            continue

        fields: dict[str, str] = {}
        for line in front.group("body").splitlines():
            if not line.strip() or line.lstrip().startswith("#"):
                continue
            key, _, value = line.partition(":")
            fields[key.strip()] = value.strip()

        try:
            ticket_id = int(_parse_scalar(fields.get("id", "")))
            blocks = _parse_list(fields.get("blocks", ""))
        except ValueError as exc:
            problems.append(f"{path.name}: {exc}")
            continue

        status = _parse_scalar(fields.get("status", ""))
        if ticket_id != int(name.group("num")):
            problems.append(f"{path.name}: id {ticket_id} does not match filename")
        if status not in STATUSES:
            problems.append(f"{path.name}: status must be one of {', '.join(STATUSES)}")

        heading = next((line for line in text.splitlines() if line.startswith("# ")), "")
        tickets.append(
            Ticket(
                number=ticket_id,
                filename=path.name,
                title=heading[2:].strip() or path.stem,
                status=status,
                blocks=blocks,
            )
        )

    by_number = {ticket.number: ticket for ticket in tickets}
    numbers = sorted(by_number)
    if numbers != list(range(1, len(numbers) + 1)):
        problems.append(f"ticket ids must be contiguous 1..{len(numbers)}; found {numbers}")

    for ticket in tickets:
        for target in ticket.blocks:
            if target not in by_number:
                problems.append(f"{ticket.filename}: blocks unknown ticket {target:04d}")
            if target == ticket.number:
                problems.append(f"{ticket.filename}: blocks itself")
        if ticket.status == "done":
            stuck = [t for t in ticket.blocks if by_number.get(t, ticket).status != "done"]
            if stuck:
                problems.append(f"{ticket.filename}: marked done but blocks open ticket(s) {stuck}")

    problems.extend(_find_cycles(tickets))
    return tickets, problems


def _find_cycles(tickets: list[Ticket]) -> list[str]:
    graph = {ticket.number: ticket.blocks for ticket in tickets}
    state: dict[int, int] = {}
    problems: list[str] = []

    def visit(node: int) -> None:
        state[node] = 1
        for target in graph.get(node, ()):
            if target not in graph:
                continue
            if state.get(target) == 1:
                problems.append(f"cycle: {node:04d} -> {target:04d}")
            elif target not in state:
                visit(target)
        state[node] = 2

    for node in graph:
        if node not in state:
            visit(node)
    return problems


def main() -> int:
    tickets, problems = collect()
    if problems:
        for problem in problems:
            print(f"error: {problem}", file=sys.stderr)
        return 1
    print(f"tickets ok ({len(tickets)})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
