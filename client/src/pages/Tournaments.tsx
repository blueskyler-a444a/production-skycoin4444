import { Redirect } from "wouter";

export default function Tournaments() {
  return (
    <>
      <p className="sr-only">Tournament prizes are disabled for cash. Demo-chip tournaments live on Events.</p>
      <Redirect to="/events" />
    </>
  );
}
