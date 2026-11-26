import DayNight from "./daynight/DayNight";

/** One page: Day job by day, Night builds by night. Earlier directions live in /parked, outside the build. */
export default function App() {
  return (
    <div id="top">
      <DayNight />
    </div>
  );
}
