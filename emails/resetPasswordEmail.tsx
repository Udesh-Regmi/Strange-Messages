import {
  Body,
  Container,
  Font,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

interface ResetPasswordEmailProps {
  username: string;
  resetUrl: string;
}

export default function ResetPasswordEmail({
  username,
  resetUrl,
}: ResetPasswordEmailProps) {
  return (
    <Html lang="en" dir="ltr">
      <Head>
        <title>Reset your password</title>
        <Font
          fontFamily="Roboto"
          fallbackFontFamily="Verdana"
          webFont={{
            url: "https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap",
            format: "woff2",
          }}
        />
      </Head>
      <Preview>Reset your Strange Messages password</Preview>
      <Body
        style={{
          backgroundColor: "#f4f4f4",
          fontFamily: "Roboto, Verdana, sans-serif",
          padding: "20px",
        }}
      >
        <Container
          style={{
            maxWidth: "600px",
            margin: "0 auto",
            backgroundColor: "#ffffff",
            borderRadius: "8px",
            overflow: "hidden",
            boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
          }}
        >
          <Section
            style={{
              backgroundColor: "#4f46e5",
              padding: "20px",
              textAlign: "center",
            }}
          >
            <Heading style={{ color: "#ffffff", fontSize: "22px", margin: 0 }}>
              Password reset requested
            </Heading>
          </Section>
          <Section style={{ padding: "24px" }}>
            <Text style={{ color: "#333333", fontSize: "16px" }}>
              Hi {username},
            </Text>
            <Text style={{ color: "#333333", fontSize: "16px" }}>
              We received a request to reset your password. Click the button
              below to choose a new password. This link expires in 30 minutes.
            </Text>
            <Section style={{ textAlign: "center", margin: "28px 0" }}>
              <Link
                href={resetUrl}
                style={{
                  backgroundColor: "#4f46e5",
                  color: "#ffffff",
                  padding: "12px 24px",
                  borderRadius: "6px",
                  textDecoration: "none",
                  fontWeight: 600,
                }}
              >
                Reset password
              </Link>
            </Section>
            <Text style={{ color: "#777777", fontSize: "12px" }}>
              If you did not request a password reset, you can safely ignore
              this email.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
