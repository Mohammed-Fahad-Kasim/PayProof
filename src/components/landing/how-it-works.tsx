const steps = [
  { title: "Create the event", description: "Add the fee and your club's UPI ID. Share one registration link anywhere." },
  { title: "Students pay & upload", description: "They pay by UPI and upload the screenshot. No account, no app download." },
  { title: "Review only the flags", description: "Duplicates, reused images and wrong amounts are caught. Approve and export." },
];

export function HowItWorks() {
  return (
    <section className="steps-grid" id="how-it-works" aria-label="How PayProof works">
      {steps.map((step, index) => (
        <article className="step-card" key={step.title}>
          <span className="step-number" aria-hidden="true">{index + 1}</span>
          <div>
            <h2 className="step-title">{step.title}</h2>
            <p className="step-description">{step.description}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
