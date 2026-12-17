import React from 'react';

const DataTable = ({ headers, rows, emptyMessage = 'Aucune donnée disponible' }) => {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-collapse">
        <thead className="sticky top-0 z-20">
          <tr className="bg-[#003366] text-white">
            {headers.map((header, index) => (
              <th
                key={index}
                className={`border border-gray-300 px-4 py-3 font-semibold ${header.align === 'center' ? 'text-center' : 'text-left'}`}
              >
                {header.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length > 0 ? (
            rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-gray-50">
                {row.cells.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className={`border border-gray-300 px-4 py-2 ${cell.align === 'center' ? 'text-center' : ''}`}
                  >
                    {cell.content}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={headers.length} className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable;
