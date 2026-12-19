import React from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { Locale } from "@/lib/billing/money";

interface ReminderEmailProps {
  locale: Locale;
  orgName: string;
  subject: string;
  bodyText: string;
  docNumber: string;
  amountFormatted: string;
  portalUrl: string;
}

export function ReminderEmailTemplate({
  locale,
  orgName,
  subject,
  bodyText,
  docNumber,
  amountFormatted,
  portalUrl,
}: ReminderEmailProps) {
  const isFr = locale === "fr";

  return (
    <Html lang={locale}>
      <Head />
      <Preview>{subject}</Preview>
      <Body
        style={{
          backgroundColor: "#F4F5F9",
          fontFamily: "Helvetica, Arial, sans-serif",
          padding: "24px 0",
        }}
      >
        <Container
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "16px",
            border: "1px solid #E6E8F0",
            padding: "32px",
            maxWidth: "560px",
          }}
        >
          <Text
            style={{
              fontSize: "12px",
              fontWeight: 700,
              color: "#5B46F6",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              margin: "0 0 8px",
            }}
          >
            {orgName}
          </Text>
          <Heading
            style={{
              fontSize: "20px",
              color: "#141720",
              margin: "0 0 16px",
            }}
          >
            {docNumber} · {amountFormatted}
          </Heading>
          <Text
            style={{
              fontSize: "14px",
              lineHeight: "1.6",
              color: "#141720",
              whiteSpace: "pre-line",
            }}
          >
            {bodyText}
          </Text>
          <Section style={{ marginTop: "24px", marginBottom: "24px" }}>
            <Button
              href={portalUrl}
              style={{
                backgroundColor: "#111318",
                color: "#FFFFFF",
                fontSize: "14px",
                fontWeight: 600,
                borderRadius: "12px",
                padding: "12px 20px",
                textDecoration: "none",
              }}
            >
              {isFr ? "Consulter le document" : "View document"}
            </Button>
          </Section>
          <Hr style={{ borderColor: "#E6E8F0", margin: "20px 0" }} />
          <Text style={{ fontSize: "12px", color: "#5C6475", margin: 0 }}>
            {isFr
              ? "Envoyé via Avelonn (Invoice · Recover · Pilot)"
              : "Sent via Avelonn (Invoice · Recover · Pilot)"}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
