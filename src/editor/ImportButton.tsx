export const ImportButton = ({ onImport }: { onImport: (json: unknown) => void }) => (
  <label className="import">
    Import
    <input
      type="file"
      accept="application/json"
      onChange={async (event) => {
        const file = event.target.files?.[0]
        if (file) onImport(JSON.parse(await file.text()))
      }}
    />
  </label>
)
