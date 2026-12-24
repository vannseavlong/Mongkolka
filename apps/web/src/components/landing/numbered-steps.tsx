import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

/** Dark band with a heading and numbered cards. `className` sets the grid columns. */
export function NumberedSteps({
  eyebrow,
  title,
  description,
  steps,
  className,
}: {
  eyebrow: string;
  title: string;
  description: string;
  steps: { title: string; description: string }[];
  className: string;
}) {
  return (
    <section className="bg-brand-deep px-5 py-20 text-primary-foreground sm:px-12 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="[&_p]:text-primary-foreground/75 [&_p:first-child]:text-brand-gold">
          <SectionHeading eyebrow={eyebrow} title={title} description={description} />
        </div>

        <ol className={`relative grid gap-6 ${className}`}>
          {steps.map((step, index) => (
            <li key={step.title}>
              <Reveal
                delay={index * 0.1}
                className="h-full rounded-3xl border border-primary-foreground/15 bg-primary-foreground/5 p-7 backdrop-blur-sm"
              >
                <span className="font-display mb-4 block text-5xl leading-none text-brand-gold">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="font-display mb-2 text-2xl font-medium">{step.title}</h3>
                <p className="text-primary-foreground/75">{step.description}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
