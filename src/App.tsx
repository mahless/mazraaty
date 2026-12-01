/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FarmProvider } from './context/FarmContext';
import { BackNavigationProvider } from './context/BackNavigationContext';
import { Dashboard } from './components/Dashboard';

export default function App() {
  return (
    <BackNavigationProvider>
      <FarmProvider>
        <Dashboard />
      </FarmProvider>
    </BackNavigationProvider>
  );
}
