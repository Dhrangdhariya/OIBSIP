const STEPS = ["Order Received", "In Kitchen", "Sent to Delivery"];

export default function StatusStepper({ status }) {
  const currentIndex = STEPS.indexOf(status);

  return (
    <div className="stepper">
      {STEPS.map((step, i) => {
        const state =
          i < currentIndex ? "done" : i === currentIndex ? "active" : "pending";
        return (
          <div className={`stepper-step stepper-${state}`} key={step}>
            <div className="stepper-dot">{i < currentIndex ? "✓" : i + 1}</div>
            <div className="stepper-label">{step}</div>
            {i < STEPS.length - 1 && <div className="stepper-connector" />}
          </div>
        );
      })}
    </div>
  );
}
