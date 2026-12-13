// The module list. The sidebar, the phone menu and the routes are all built from this.
// To add a module: make a file in this folder that exports a page component, then add one line here.
//   id     -> the URL (#id) and its key
//   group  -> which sidebar section it sits in
//   tab    -> true to put it in the phone's bottom bar (keep it to 4)
import Home from "./home.jsx";
import Today from "./today.jsx";
import Tonight from "./tonight.jsx";
import Journal from "./journal.jsx";
import Notes from "./notes.jsx";
import Reading from "./reading.jsx";
import Gym from "./gym.jsx";
import Todo from "./todo.jsx";
import Shopping from "./shopping.jsx";
import Trading from "./trading.jsx";
import Jobs from "./jobs.jsx";
import Plan from "./plan.jsx";
import Settings from "./settings.jsx";

export const GROUPS = ["Daily", "Life", "Work", "You"];

export const MODULES = [
  { id: "home", label: "Home", icon: "home", group: "Daily", tab: true, Page: Home },
  { id: "today", label: "Today", icon: "today", group: "Daily", tab: true, Page: Today },
  { id: "todo", label: "To-do", icon: "todo", group: "Daily", tab: true, Page: Todo },
  { id: "tonight", label: "Tonight", icon: "tonight", group: "Daily", Page: Tonight },
  { id: "journal", label: "Journal", icon: "journal", group: "Daily", Page: Journal },
  { id: "notes", label: "Notes", icon: "notes", group: "Daily", Page: Notes },
  { id: "read", label: "Reading", icon: "read", group: "Life", tab: true, Page: Reading },
  { id: "gym", label: "Gym", icon: "gym", group: "Life", Page: Gym },
  { id: "shopping", label: "Shopping", icon: "shop", group: "Life", Page: Shopping },
  { id: "trades", label: "Trading", icon: "trades", group: "Work", Page: Trading },
  { id: "jobs", label: "Jobs", icon: "jobs", group: "Work", Page: Jobs },
  { id: "plan", label: "The plan", icon: "plan", group: "You", Page: Plan },
  { id: "settings", label: "Settings", icon: "settings", group: "You", Page: Settings }
];
