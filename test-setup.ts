// Preloaded by `bun test` (see bunfig.toml): gives the React component tests
// a DOM and lets @testing-library/react's act() know it's in a test runner.
import { GlobalRegistrator } from '@happy-dom/global-registrator';

GlobalRegistrator.register();

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
