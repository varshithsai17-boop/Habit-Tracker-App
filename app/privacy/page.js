export const metadata = {
  title: 'Privacy Policy · Tracker',
  description: 'How Tracker and its body-coach integration handle personal and health data.',
};

const wrap = {
  maxWidth: 720,
  margin: '0 auto',
  padding: '48px 20px 64px',
  lineHeight: 1.6,
  color: 'var(--label)',
  fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif',
};
const h1 = { fontSize: 30, fontWeight: 700, margin: '0 0 4px' };
const h2 = { fontSize: 19, fontWeight: 600, margin: '32px 0 8px' };
const muted = { color: 'var(--label-secondary)', fontSize: 14, margin: 0 };
const link = { color: 'var(--primary)' };

export default function PrivacyPage() {
  return (
    <main style={{ background: 'var(--bg-primary)', minHeight: '100vh' }}>
      <article style={wrap}>
        <h1 style={h1}>Privacy Policy</h1>
        <p style={muted}>Tracker and its body-coach integration · Last updated 14 December 2026</p>

        <h2 style={h2}>Who this is for</h2>
        <p>
          Tracker is a personal habit-tracking app built and used by one person, its owner. It is not
          offered to the public. This policy explains what the app and its body-coach integration do
          with data, including data read from Google.
        </p>

        <h2 style={h2}>Data from Google Health</h2>
        <p>
          With the owner&apos;s permission, the integration reads the owner&apos;s own activity, sleep and
          health-metric data (such as steps, heart rate and sleep) through the Google Health API, using
          read-only access. It never writes to, changes or deletes anything in the owner&apos;s Google account.
        </p>

        <h2 style={h2}>How the data is used</h2>
        <p>
          The data is stored in a private database and used only to give the owner personal wellness
          insights and coaching about their own habits. It is not used for advertising, is not sold, and is
          not shared with or transferred to anyone else, except the service providers that host the app and
          database and only as needed to run it.
        </p>
        <p>
          Use of information received from Google APIs adheres to the{' '}
          <a style={link} href="https://developers.google.com/terms/api-services-user-data-policy">
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements, and to the{' '}
          <a style={link} href="https://developers.google.com/health/policies/health-api-developer-user-data-policy">
            Google Health API Developer and User Data Policy
          </a>
          .
        </p>

        <h2 style={h2}>Data you enter in Tracker</h2>
        <p>
          Habits logged in the app, such as workouts, meals and other daily entries, are stored in the
          same private database, protected by sign-in, and used only to show the owner their own progress.
        </p>

        <h2 style={h2}>Storage and security</h2>
        <p>
          Data is held in a Supabase database with access restricted to the owner. Access tokens and
          secrets are kept server-side and are never placed in the app&apos;s pages or code.
        </p>

        <h2 style={h2}>Removing access and data</h2>
        <p>
          Google access can be withdrawn at any time from{' '}
          <a style={link} href="https://myaccount.google.com/permissions">
            Google Account permissions
          </a>
          . Stored data can be deleted by the owner at any time from the database.
        </p>

        <h2 style={h2}>Contact</h2>
        <p>
          Questions about this policy can be raised through{' '}
          <a style={link} href="https://github.com/varshithsai17-boop">
            the owner&apos;s GitHub profile
          </a>
          .
        </p>
      </article>
    </main>
  );
}
