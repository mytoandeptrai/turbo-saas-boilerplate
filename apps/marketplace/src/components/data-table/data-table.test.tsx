import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { DataTable } from './data-table'

import type { ColumnDef } from '@tanstack/react-table'

interface Row {
  id: string
  name: string
}

const columns: ColumnDef<Row>[] = [{ accessorKey: 'name', header: 'Name' }]

describe('dataTable', () => {
  it('renders one row per item under the column headers', () => {
    render(
      <DataTable
        columns={columns}
        data={[
          { id: '1', name: 'Weather API' },
          { id: '2', name: 'Canvas Backpack' },
        ]}
      />,
    )

    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument()
    expect(screen.getByText('Weather API')).toBeInTheDocument()
    expect(screen.getByText('Canvas Backpack')).toBeInTheDocument()
  })

  it('shows the empty text when there is no data', () => {
    render(<DataTable columns={columns} data={[]} emptyText="Nothing here" />)

    expect(screen.getByText('Nothing here')).toBeInTheDocument()
  })

  it('reports row clicks', async () => {
    const onRowClick = vi.fn<(row: Row) => void>()
    const row = { id: '1', name: 'Weather API' }
    render(<DataTable columns={columns} data={[row]} onRowClick={onRowClick} />)

    await userEvent.click(screen.getByText('Weather API'))

    expect(onRowClick).toHaveBeenCalledWith(row)
  })
})
