import type { Quote, RequestStatus } from "../data/schema";
import { formatMoney, isQuoteExpired } from "../lib/request-rules";
import { Fact, FactList, Section } from "./facts";
import { formatDay, formatMoment } from "./format-date";

export function QuoteSummary({
  quote,
  status,
  quotedAt,
  today,
}: {
  quote: Quote;
  status: RequestStatus;
  quotedAt: string | null;
  today: string;
}) {
  return (
    <Section title="Quote">
      {status === "quoted" && isQuoteExpired(quote, today) && (
        <p className="text-sm text-destructive">This quote has run out, so the couple cannot accept it. Change it to set a new date.</p>
      )}
      <FactList>
        <Fact label="Price">{formatMoney(quote.amount)}</Fact>
        {quote.annualCost !== null && <Fact label="Yearly cost">{formatMoney(quote.annualCost)}</Fact>}
        <Fact label="Included" wide>
          {quote.scope}
        </Fact>
        {quote.exclusions && (
          <Fact label="Not included" wide>
            {quote.exclusions}
          </Fact>
        )}
        <Fact label="When it will be ready" wide>
          {quote.timeline}
        </Fact>
        <Fact label="Rounds of changes">{quote.revisions}</Fact>
        <Fact label="Can be accepted until">{formatDay(quote.validUntil)}</Fact>
        {quotedAt && <Fact label="Sent">{formatMoment(quotedAt)}</Fact>}
      </FactList>
    </Section>
  );
}
