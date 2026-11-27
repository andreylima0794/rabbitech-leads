const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/**
 * Formata uma data ISO (UTC) como "dd/mm/aaaa hh:mm" no fuso do navegador.
 * Monta o texto a partir das partes para não depender da pontuação que o
 * Intl usa entre data e hora. Se a data for inválida, devolve o texto original.
 */
export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  const parts = Object.fromEntries(
    dateTimeFormatter.formatToParts(date).map((part) => [part.type, part.value]),
  )
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`
}

/** "Todos — página 2", "Convertido — página 1". */
export function describeQuery(status: string, page: number): string {
  return `${status} — página ${page}`
}

/** "Nenhum lead", "1 lead", "42 leads". */
export function formatLeadCount(total: number): string {
  if (total === 0) return 'Nenhum lead'
  return total === 1 ? '1 lead' : `${total} leads`
}
