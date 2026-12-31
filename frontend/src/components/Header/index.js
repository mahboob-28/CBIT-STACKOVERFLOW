import React, { useEffect, useState } from "react";
import { Link, useHistory, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { signOut } from "firebase/auth";
import Search from "@material-ui/icons/Search";
import Help from "@material-ui/icons/Help";
import Close from "@material-ui/icons/Close";
import { auth } from "../../firebase";
import { selectUser } from "../../feature/userSlice";
import "./css/index.css";

function Header() {
  const user = useSelector(selectUser);
  const history = useHistory();
  const location = useLocation();
  const query = new URLSearchParams(location.search).get("search") || "";
  const [term, setTerm] = useState(query);
  useEffect(() => setTerm(query), [query, location.key]);

  async function logout() {
    await signOut(auth);
    history.replace("/auth");
  }

  function search(event) {
    event.preventDefault();
    history.push(term.trim() ? "/?search=" + encodeURIComponent(term.trim()) : "/");
  }

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link to="/" className="brand" aria-label="CBIT Stack Overflow">
          <img src="/cbit.svg" alt="" />
          <span>CBIT <b>Stack Overflow</b></span>
        </Link>
        {user && <>
          <Link className="top-link" to="/?view=guide">About</Link>
          <Link className="top-link" to="/?view=tags">Topics</Link>
          <form role="search" className="qa-search" onSubmit={search}>
            <button type="submit" aria-label="Search"><Search /></button>
            <input aria-label="Search questions" value={term} placeholder="Search questions, tags or authors…"
              onChange={event => setTerm(event.target.value)} />
            {term && <button type="button" aria-label="Clear search" onClick={() => {
              setTerm("");
              if (query) history.push("/");
            }}><Close fontSize="small" /></button>}
          </form>
          <Link className="help-link" to="/?view=guide" aria-label="Community help"><Help fontSize="small" /></Link>
          <div className="account">
            <Link to="/?view=mine" title="My questions"><b aria-hidden="true">{user.displayName?.[0]?.toUpperCase()}</b><span>{user.displayName}</span></Link>
            <button onClick={logout}>Log out</button>
          </div>
        </>}
      </div>
    </header>
  );
}

export default Header;
