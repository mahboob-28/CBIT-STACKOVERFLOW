import { useEffect, useState } from "react";
import { BrowserRouter as Router, Switch, Route, Redirect } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { onAuthStateChanged } from "firebase/auth";
import StackOverflow from "./components/StackOverflow";
import Sidebar from "./components/StackOverflow/Sidebar";
import Resources from "./components/StackOverflow/Resources";
import Header from "./components/Header";
import AddQuestion from "./components/AddQuestion";
import ViewQuestion from "./components/ViewQuestion";
import Auth from "./components/Auth";
import { login, logout, selectUser } from "./feature/userSlice";
import { auth, profile } from "./firebase";

function App() {
  const user = useSelector(selectUser);
  const dispatch = useDispatch();
  const [ready, setReady] = useState(false);

  useEffect(() => onAuthStateChanged(auth, (account) => {
    dispatch(account ? login(profile(account)) : logout());
    setReady(true);
  }), [dispatch]);

  if (!ready) return <div role="status">Loading CBIT Stack Overflow…</div>;

  return (
    <Router>
      <Header />
      <Switch>
        <Route exact path="/auth" component={Auth} />
        {!user && <Redirect to={{ pathname: "/auth", state: { from: window.location.pathname + window.location.search } }} />}
        <Route>
          <div className="qa-board">
            <Sidebar />
            <Switch>
              <Route exact path="/" component={StackOverflow} />
              <Route exact path={["/add-question", "/question"]}>
                <div className="qa-content">
                  <Route exact path="/add-question" component={AddQuestion} />
                  <Route exact path="/question" component={ViewQuestion} />
                  <Resources />
                </div>
              </Route>
              <Redirect to="/" />
            </Switch>
          </div>
        </Route>
      </Switch>
    </Router>
  );
}

export default App;
