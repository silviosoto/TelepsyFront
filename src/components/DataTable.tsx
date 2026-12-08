"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/Button";

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  render: (row: T, index: number) => React.ReactNode;
  className?: string;
  headerClassName?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  isLoading?: boolean;
  emptyMessage?: string;
  className?: string;
  showPagination?: boolean;
  page?: number;
  pageSize?: number;
  totalCount?: number;
  onPageChange?: (nextPage: number) => void;
}

export function DataTable<T>({
  columns,
  data,
  isLoading = false,
  emptyMessage = "No se encontraron registros.",
  className,
  showPagination = false,
  page = 1,
  pageSize = 10,
  totalCount = 0,
  onPageChange,
}: DataTableProps<T>) {
  const totalPages = totalCount > 0 ? Math.max(1, Math.ceil(totalCount / pageSize)) : 1;

  return (
    <div className={cn("bg-white rounded-3xl shadow-sm border border-glass-border overflow-hidden", className)}>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-secondary/5 border-b border-glass-border text-foreground/60 text-sm">
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cn("p-4 font-semibold uppercase tracking-wider", column.headerClassName)}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} className="p-8 text-center text-foreground/40">
                  <div className="flex justify-center items-center gap-3">
                    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                  <div className="mt-2">Cargando...</div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-12 text-center text-foreground/40">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row, index) => (
                <tr
                  key={index}
                  className="border-b border-glass-border/50 hover:bg-secondary/5 transition-colors group"
                >
                  {columns.map((column) => (
                    <td
                      key={`${column.key}-${index}`}
                      className={cn("p-4 align-top", column.className)}
                    >
                      {column.render(row, index)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showPagination && totalCount > 0 && (
        <div className="flex flex-col gap-3 border-t border-glass-border bg-secondary/5 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-foreground/60">
            Mostrando {Math.min((page - 1) * pageSize + 1, totalCount)} a {Math.min(page * pageSize, totalCount)} de {totalCount} resultados
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onPageChange?.(Math.max(1, page - 1))}
              disabled={page <= 1 || !onPageChange}
            >
              Anterior
            </Button>
            <span className="min-w-[90px] text-center text-sm font-medium text-foreground/70">
              Página {page} de {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onPageChange?.(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages || !onPageChange}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
