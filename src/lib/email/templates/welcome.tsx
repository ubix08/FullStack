import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
  Hr,
} from '@react-email/components'

interface WelcomeEmailProps {
  name: string
  dashboardUrl: string
}

const styles = {
  body:       { backgroundColor: '#f6f9fc', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' },
  container:  { maxWidth: '600px', margin: '0 auto', padding: '40px 20px' },
  card:       { backgroundColor: '#ffffff', borderRadius: '8px', padding: '40px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' },
  heading:    { color: '#1a1a1a', fontSize: '24px', fontWeight: '700', margin: '0 0 16px' },
  text:       { color: '#444', fontSize: '16px', lineHeight: '1.6', margin: '0 0 24px' },
  button:     { backgroundColor: '#000', color: '#fff', padding: '12px 28px', borderRadius: '6px', textDecoration: 'none', fontSize: '16px', fontWeight: '600' },
  footer:     { color: '#999', fontSize: '12px', textAlign: 'center' as const, marginTop: '32px' },
}

export function WelcomeEmail({ name, dashboardUrl }: WelcomeEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Welcome to YourApp — your account is ready!</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <div style={styles.card}>
            <Heading style={styles.heading}>Welcome, {name}! 🎉</Heading>
            <Text style={styles.text}>
              Your account is all set. We&apos;re excited to have you on board.
              Click the button below to explore your dashboard and get started.
            </Text>
            <Section style={{ textAlign: 'center', margin: '32px 0' }}>
              <Button href={dashboardUrl} style={styles.button}>
                Go to Dashboard
              </Button>
            </Section>
            <Hr style={{ borderColor: '#e5e7eb', margin: '32px 0' }} />
            <Text style={{ ...styles.text, fontSize: '14px', color: '#666' }}>
              If you have any questions, just reply to this email — we&apos;re happy to help.
            </Text>
          </div>
          <Text style={styles.footer}>
            If you didn&apos;t create an account, you can safely ignore this email.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export default WelcomeEmail
