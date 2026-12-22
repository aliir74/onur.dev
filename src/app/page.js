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
  openGraph: {
    title: sharedMetadata.title,
    description,
    url: '/'
  }
}

export const viewport = {
  themeColor: '#EEF1F6'
}
