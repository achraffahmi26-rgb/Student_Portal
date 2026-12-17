const DataTable = ({ headers, rows, emptyMessage = 'Aucune donnée disponible', caption }) => (
  <div className="overflow-x-auto rounded-2xl border border-primary-900/10">
    <table className="min-w-full border-collapse bg-white text-sm">
      {caption && <caption className="sr-only">{caption}</caption>}
      <thead>
        <tr className="bg-primary text-left text-cream">
          {headers.map((header, index) => (
            <th
              key={index}
              scope="col"
              className={`px-4 py-3 text-xs font-bold uppercase tracking-wider ${
                header.align === 'center' ? 'text-center' : header.align === 'right' ? 'text-right' : ''
              }`}
            >
              {header.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-primary-900/5">
        {rows.length > 0 ? (
          rows.map((row, rowIndex) => (
            <tr key={row.key ?? rowIndex} className="transition hover:bg-primary-50/70">
              {row.cells.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className={`px-4 py-3 text-ink ${
                    cell.align === 'center' ? 'text-center' : cell.align === 'right' ? 'text-right' : ''
                  }`}
                >
                  {cell.content}
                </td>
              ))}
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={headers.length} className="px-4 py-10 text-center text-muted">
              {emptyMessage}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);

export default DataTable;
