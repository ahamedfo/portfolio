import type { Config } from 'tailwindcss'

/**
 * Shared tokens for the studio and the longer work/research pages.
 * Colors resolve through the two themes in app/studio.css.
 * The existing type and spacing scale keeps the detailed pages consistent.
 */
const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './content/**/*.{js,ts,tsx,md,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--canvas) / <alpha-value>)',
        surface: { 1: 'rgb(var(--surface-1) / <alpha-value>)', 2: 'rgb(var(--surface-2) / <alpha-value>)', 3: 'rgb(var(--surface-3) / <alpha-value>)', 4: 'rgb(var(--surface-4) / <alpha-value>)' },
        hairline: 'rgb(var(--hairline) / <alpha-value>)',
        'hairline-strong': 'rgb(var(--hairline-strong) / <alpha-value>)',
        ink: { DEFAULT: 'rgb(var(--ink) / <alpha-value>)', muted: 'rgb(var(--ink-muted) / <alpha-value>)', subtle: 'rgb(var(--ink-subtle) / <alpha-value>)' },
        control: 'rgb(var(--control) / <alpha-value>)',
        primary: { DEFAULT: 'rgb(var(--primary) / <alpha-value>)', hover: 'rgb(var(--primary-hover) / <alpha-value>)', focus: 'rgb(var(--primary-focus) / <alpha-value>)' },
        success: '#509967',
        chart: { industry: 'rgb(var(--chart-industry) / <alpha-value>)', research: 'rgb(var(--chart-research) / <alpha-value>)', held: 'rgb(var(--chart-held) / <alpha-value>)' },
      },

      fontFamily: {
        // One family from display to body, per the typography principles.
        // Inter is the substitute DESIGN.md itself names.
        sans: ['var(--font-sans)', 'SF Pro Display', 'system-ui', 'sans-serif'],
        // Data readouts only. Stays out of marketing chrome.
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },

      fontSize: {
        // Tracking pulls aggressively negative on display, roughly 4% of size,
        // and relaxes to nothing at body. The eyebrow goes the other way.
        'display-xl': ['5rem', { lineHeight: '1.05', letterSpacing: '-0.1875rem', fontWeight: '600' }],
        'display-lg': ['3.5rem', { lineHeight: '1.10', letterSpacing: '-0.1125rem', fontWeight: '600' }],
        'display-md': ['2.5rem', { lineHeight: '1.15', letterSpacing: '-0.0625rem', fontWeight: '600' }],
        headline: ['1.75rem', { lineHeight: '1.20', letterSpacing: '-0.0375rem', fontWeight: '600' }],
        'card-title': ['1.375rem', { lineHeight: '1.25', letterSpacing: '-0.025rem', fontWeight: '500' }],
        subhead: ['1.25rem', { lineHeight: '1.40', letterSpacing: '-0.0125rem', fontWeight: '400' }],
        'body-lg': ['1.125rem', { lineHeight: '1.6' }],
        body: ['1rem', { lineHeight: '1.6' }],
        'body-sm': ['0.875rem', { lineHeight: '1.5' }],
        caption: ['0.8125rem', { lineHeight: '1.4' }],
        eyebrow: ['0.6875rem', { lineHeight: '1', letterSpacing: '0.04em', fontWeight: '500' }],
      },

      spacing: {
        // 4px base. `section` is the one that matters: 96px of nothing is what
        // makes the page breathe instead of stack.
        section: '6rem',
      },

      borderRadius: {
        xs: '4px', // chips, status badges
        sm: '6px', // inline tags
        md: '8px', // buttons, inputs. never pill
        lg: '12px', // cards and panels. the default
        xl: '16px', // the big framed figures
      },

      maxWidth: {
        prose: '62ch',
        frame: '1040px',
      },
    },
  },
  plugins: [],
}

export default config
