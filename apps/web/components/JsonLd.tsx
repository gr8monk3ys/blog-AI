/**
 * A schema.org JSON-LD block. It is data, not a script the browser runs, so it
 * ships no client JavaScript. `<` is escaped so a string in the data can never
 * close the tag.
 */
export default function JsonLd({ data }: { data: object }): React.ReactElement {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}
