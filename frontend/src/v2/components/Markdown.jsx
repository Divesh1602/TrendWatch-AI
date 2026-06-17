import { renderMarkdown } from '../lib/markdown'

export default function Markdown({ children = '', className = '' }) {
  return <div className={`prose-tw ${className}`} dangerouslySetInnerHTML={renderMarkdown(children)} />
}
