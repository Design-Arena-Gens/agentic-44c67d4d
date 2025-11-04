import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Video Frame Editor - Create HD Videos',
  description: 'Create and edit videos frame by frame up to 10 minutes in HD quality',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
