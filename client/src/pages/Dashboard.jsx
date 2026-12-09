import Navbar from "../components/Navbar";
import VoiceStudio from "../VoiceStudio";
import DailyUsage from "../components/DailyUsage";

export default function Dashboard() {
  return (
    <div className="dashboard-page">

      <Navbar />

      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          padding: "0 20px"
        }}
      >
        <DailyUsage />
      </div>

      <VoiceStudio />

    </div>
  );
}