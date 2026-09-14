import type { ReactNode } from 'react'

import styles from './Table.module.scss'

export type TableHeader = {
  id: string
  content: ReactNode
}

type TableProps = {
  columns: TableHeader[]
  rows: TableHeader[]
  /** Content of the cell where a row and a column meet. */
  renderCell: (rowId: string, columnId: string) => ReactNode
  caption?: ReactNode
  /** Content of the top-left corner of the table. */
  cornerContent?: ReactNode
}

/**
 * Reusable table with both row and column headers.
 * On narrow screens it scrolls horizontally while row headers stay in place.
 */
export function Table({ columns, rows, renderCell, caption, cornerContent }: TableProps) {
  return (
    <div className={styles.scroller}>
      <table className={styles.table}>
        {caption ? <caption className={styles.caption}>{caption}</caption> : null}
        <thead>
          <tr>
            <td className={styles.corner}>{cornerContent}</td>
            {columns.map((column) => (
              <th key={column.id} scope="col" className={styles.columnHeader}>
                {column.content}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row" className={styles.rowHeader}>
                {row.content}
              </th>
              {columns.map((column) => (
                <td key={column.id} className={styles.cell}>
                  {renderCell(row.id, column.id)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
