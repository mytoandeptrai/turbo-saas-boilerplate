'use client'

import { flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { Skeleton } from '@workspace/ui/components/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@workspace/ui/components/table'
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from 'lucide-react'

import type { ColumnDef, OnChangeFn, SortingState } from '@tanstack/react-table'

interface DirectoryTableProps<TData> {
  columns: ColumnDef<TData>[]
  data: TData[]
  isLoading?: boolean
  emptyText: string
  /** Sorting is applied by the API; the table only reports the requested order */
  sorting: SortingState
  onSortingChange: OnChangeFn<SortingState>
}

const SKELETON_ROW_KEYS = ['a', 'b', 'c', 'd', 'e', 'f']

export function DirectoryTable<TData>({
  columns,
  data,
  isLoading,
  emptyText,
  sorting,
  onSortingChange,
}: DirectoryTableProps<TData>) {
  'use no memo'

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange,
    manualSorting: true,
    enableSortingRemoval: false,
    getCoreRowModel: getCoreRowModel(),
  })
  const rows = table.getRowModel().rows

  return (
    <div className="overflow-hidden rounded-lg border border-stone-200 bg-white">
      <Table>
        <TableHeader className="bg-[#FAF9F6]">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const label = flexRender(header.column.columnDef.header, header.getContext())
                const sorted = header.column.getIsSorted()
                return (
                  <TableHead
                    key={header.id}
                    className="text-slate-600"
                    aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : undefined}
                  >
                    {header.column.getCanSort() ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 font-medium hover:text-slate-900"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {label}
                        {sorted === 'asc' && <ArrowUpIcon className="size-3.5" />}
                        {sorted === 'desc' && <ArrowDownIcon className="size-3.5" />}
                        {!sorted && <ChevronsUpDownIcon className="size-3.5 opacity-40" />}
                      </button>
                    ) : (
                      label
                    )}
                  </TableHead>
                )
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {isLoading &&
            SKELETON_ROW_KEYS.map((rowKey) => (
              <TableRow key={rowKey}>
                {table.getVisibleLeafColumns().map((column) => (
                  <TableCell key={column.id}>
                    <Skeleton className="h-4 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          {!isLoading && rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center text-slate-500">
                {emptyText}
              </TableCell>
            </TableRow>
          )}
          {!isLoading &&
            rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="align-top text-slate-800">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </div>
  )
}
