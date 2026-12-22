import { DiffHome } from '@/components/diff-home'
import { ScrollArea } from '@/components/scroll-area'
import { sharedMetadata } from '@/app/shared-metadata'

export default function Home() {
  return (
    <ScrollArea>
      <DiffHome />
    </ScrollArea>
  )
}

const description =
  'Software engineer and team lead in Vancouver. My work as a diff, drawn with every pull request I merged.'

export const metadata = {
  description,
  // this replaces the openGraph of the layout as a whole, so it repeats what stays the same
  openGraph: {
    title: sharedMetadata.title,
    description,
    type: 'website',
    url: '/',
    siteName: sharedMetadata.title,
    locale: 'en_IE'
  }
}

export const viewport = {
  themeColor: '#EEF1F6'
}
