import Link from "next/link";

import { headline, type Thought } from "@/lib/thoughts";

export function NoteRows({
  thoughts,
  between = false,
}: {
  thoughts: Thought[];
  between?: boolean;
}) {
  return (
    <div className={between ? "rows rows--between" : "rows"}>
      {thoughts.map((thought) => (
        <Link key={thought.date} href={`/thoughts/${thought.date}`} className="row">
          <span>{headline(thought)}</span>
        </Link>
      ))}
    </div>
  );
}
