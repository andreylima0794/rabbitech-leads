import styles from './App.module.css'

function App() {
  return (
    <>
      <header className={styles.brandBar}>
        <div className={styles.container}>
          <span className={styles.brandTitle}>Gestão de clientes</span>
        </div>
      </header>

      <main className={styles.container}>
        <h1 className={styles.pageTitle}>Leads</h1>
      </main>
    </>
  )
}

export default App
