// Minimal typings for the parts of logic-solver used by the benchmark.
declare module 'logic-solver' {
  type Formula = string | object
  interface Solution {
    getTrueVars(): string[]
  }
  class Solver {
    require(...formulas: Formula[]): void
    forbid(...formulas: Formula[]): void
    solve(): Solution | null
  }
  const Logic: {
    Solver: typeof Solver
    exactlyOne(...operands: Formula[]): Formula
    atMostOne(...operands: Formula[]): Formula
    and(...operands: Formula[]): Formula
  }
  export default Logic
}
