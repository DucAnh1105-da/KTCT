import { useEffect } from "react";
import questionsData from "./data/questions.json";
import { Layout, useRoute } from "./components/Layout";
import { StoreProvider } from "./context";
import Dashboard from "./pages/Dashboard";
import Theory from "./pages/Theory";
import Bank from "./pages/Bank";
import Practice from "./pages/Practice";
import Exam from "./pages/Exam";
import Wrong from "./pages/Wrong";
import Stats from "./pages/Stats";
import Sources from "./pages/Sources";

function Routes() {
  const [route] = useRoute();
  switch (route) {
    case "theory": return <Theory />;
    case "bank": return <Bank />;
    case "practice": return <Practice />;
    case "exam": return <Exam />;
    case "wrong": return <Wrong />;
    case "stats": return <Stats />;
    case "sources": return <Sources />;
    default: return <Dashboard />;
  }
}

export default function App() {
  const [route, setRoute] = useRoute();
  const totalQuestions = questionsData.questions.length;

  useEffect(() => {
    if (!window.location.hash) window.location.hash = "/dashboard";
  }, []);

  return (
    <StoreProvider>
      <Layout route={route} setRoute={setRoute} totalQuestions={totalQuestions}>
        <Routes />
      </Layout>
    </StoreProvider>
  );
}
