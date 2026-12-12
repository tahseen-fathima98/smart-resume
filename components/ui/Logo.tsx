import React from 'react'

export default function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <rect width="64" height="64" rx="19" fill="#4338ca" />
      <path d="M20 46V18h12c7 0 11 3.4 11 9 0 4-2.1 6.8-5.8 8.1L45 46h-8.2l-6.7-9.6h-3V46H20Zm7.1-15.4h4.5c2.8 0 4.2-1.2 4.2-3.5s-1.4-3.5-4.2-3.5h-4.5v7Z" fill="white" />
      <path d="m47 13 1.4 3.6L52 18l-3.6 1.4L47 23l-1.4-3.6L42 18l3.6-1.4L47 13Z" fill="#c4b5fd" />
    </svg>
  )
}
