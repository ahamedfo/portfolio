import type { Metadata } from 'next'
import DailyNote from '@/components/studio/DailyNote'
import { dailyEntries } from '@/lib/daily'

export const metadata: Metadata = {
  title: 'Notebook | Ahamed Fofana',
  description:
    'Short notes on building agents, security, research, and things I am figuring out.',
}

export default function Notes() {
  return (
    <div className="studio-notebook">
      <header>
        <p className="section-index">The notebook</p>
        <h1>Worth keeping.</h1>
        <p>
          Things I built, questions I am testing, and the moments something
          starts to make sense. One highlight when there is something worth
          sharing.
        </p>
      </header>
      <div className="notebook-entries">
        {dailyEntries.map((entry) => (
          <DailyNote key={entry.id} entry={entry} compact />
        ))}
      </div>
      <p className="notebook-end">More pages as I go.</p>
    </div>
  )
}
