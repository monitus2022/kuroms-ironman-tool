import { ScsBudgetAdvisorView } from './ScsBudgetAdvisorView';
import {
  useScsBudgetAdvisorModel,
  type ScsBudgetAdvisorCardProps,
} from './useScsBudgetAdvisorModel';

export type { ScsPolicyTone } from './useScsBudgetAdvisorModel';

export function ScsBudgetAdvisorCard(props: ScsBudgetAdvisorCardProps) {
  const model = useScsBudgetAdvisorModel(props);
  return <ScsBudgetAdvisorView model={model} />;
}
