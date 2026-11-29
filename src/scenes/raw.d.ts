// A prepared scene is read as text and validated like any saved board.
declare module '*.board.json?raw' { const text: string; export default text; }
