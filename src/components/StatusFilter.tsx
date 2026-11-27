import type { StatusFilter as StatusFilterValue } from '../types/lead'
import styles from './StatusFilter.module.css'

const OPTIONS: readonly StatusFilterValue[] = ['Todos', 'Novo', 'Em contato', 'Convertido']

interface StatusFilterProps {
  /** Filtro selecionado pelo usuário. */
  value: StatusFilterValue
  /**
   * Filtro dos dados que estão na tabela. Quando difere do selecionado
   * (carregando ou falha), essa opção recebe a marca "exibindo".
   */
  displayedValue: StatusFilterValue | null
  /** A consulta do filtro selecionado falhou: a opção recebe contorno tracejado e ⚠. */
  selectedFailed?: boolean
  onChange: (value: StatusFilterValue) => void
}

/**
 * Escolha única de status. Usa rádios nativos: o navegador já cuida da
 * seleção única e da navegação por setas no teclado.
 */
export function StatusFilter({
  value,
  displayedValue,
  selectedFailed = false,
  onChange,
}: StatusFilterProps) {
  const showDisplayedMark = displayedValue !== null && displayedValue !== value

  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>Status</legend>
      <div className={styles.options}>
        {OPTIONS.map((option) => {
          const isDisplayed = showDisplayedMark && option === displayedValue
          const isFailed = selectedFailed && option === value
          const optionClass = [
            styles.option,
            isDisplayed ? styles.displayed : '',
            isFailed ? styles.failed : '',
          ].join(' ')
          return (
            <label key={option} className={optionClass}>
              <input
                type="radio"
                name="status-filter"
                value={option}
                checked={option === value}
                onChange={() => onChange(option)}
                className={styles.input}
              />
              <span className={styles.text}>
                {isFailed && (
                  <span className={styles.failedIcon} aria-hidden="true">
                    ⚠
                  </span>
                )}
                {option}
                {isDisplayed && <span className={styles.mark}>exibindo</span>}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
