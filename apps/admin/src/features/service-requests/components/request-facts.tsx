import type { ServiceRequest } from "../data/schema";
import { isSafeLink, STATUS_LABEL } from "../lib/request-rules";
import { Fact, FactList, Section } from "./facts";
import { formatDay, formatMoment } from "./format-date";

export function RequestFacts({ request }: { request: ServiceRequest }) {
  const ended = request.status === "closed" || request.status === "declined";
  return (
    <Section title="What they asked for">
      <FactList>
        <Fact label="In their words" wide>
          {request.summary}
        </Fact>
        {request.desiredDomain && <Fact label="Domain they want">{request.desiredDomain}</Fact>}
        <Fact label="Needed by">{formatDay(request.neededBy)}</Fact>
        {request.coupleSlug && <Fact label="Site name">{request.coupleSlug}</Fact>}
        {request.decidedAt && <Fact label="Decided">{formatMoment(request.decidedAt)}</Fact>}
        {request.referenceLinks.length > 0 && (
          <Fact label="Links they shared" wide>
            <ul className="flex flex-col gap-1">
              {request.referenceLinks.map((link, i) => (
                <li key={i}>
                  {isSafeLink(link) ? (
                    <a className="underline underline-offset-4" href={link} target="_blank" rel="noopener noreferrer">
                      {link}
                    </a>
                  ) : (
                    link
                  )}
                </li>
              ))}
            </ul>
          </Fact>
        )}
        {ended && (
          <Fact label={`${STATUS_LABEL[request.status]} by ${request.closedBy === "couple" ? "the couple" : "Mongkolka"}`} wide>
            {request.closedReason ?? "No reason given"}
          </Fact>
        )}
      </FactList>
    </Section>
  );
}
