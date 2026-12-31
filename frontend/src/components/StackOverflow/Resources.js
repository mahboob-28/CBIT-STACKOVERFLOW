import React from "react";
import { Link } from "react-router-dom";
import CreateIcon from "@material-ui/icons/Create";
import CodeIcon from "@material-ui/icons/Code";
import ChatIcon from "@material-ui/icons/ChatBubbleOutline";
import PersonIcon from "@material-ui/icons/PeopleOutline";

export default function Resources({ tags }) {
  return (
    <aside className="qa-resources" aria-label="Community resources">
      <div className="qa-widget">
        <section>
          <h2>CBIT community</h2>
          <Link to="/?view=guide"><CreateIcon />How to ask a good question</Link>
          <Link to="/add-question"><CodeIcon />Share a code example</Link>
        </section>
        <section>
          <h2>Get involved</h2>
          <Link to="/?sort=unanswered"><ChatIcon />Help answer open questions</Link>
          <Link to="/?view=users"><PersonIcon />Explore campus contributors</Link>
        </section>
      </div>
      {tags?.length > 0 && <div className="qa-widget">
        <section>
          <h2>Popular tags <Link to="/?view=tags">See all</Link></h2>
          {tags.slice(0, 6).map(([name, count]) => <Link key={name} to={"/?tag=" + encodeURIComponent(name)}>
            <span className="qa-tag">{name}</span><small>{count} {count === 1 ? "question" : "questions"}</small>
          </Link>)}
        </section>
      </div>}
    </aside>
  );
}
