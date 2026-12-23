# All about Superior Chaos Scroll (SCS)

## Foreword

This documentation is related to formula in KuroMS. For more info, check out `FORMULA.MD`.

## Increase in power relative to attribute and attack

KuroMS has a very easy path for gear upgrade: `Superior Chaos Scroll (SCS)`.

Each scroll is randomly generated with 2 values:
- 1 chosen attribute between +10 to +20
- 1 chosen attack between +5 to +10
All ranges of value has equal chance of being generated.
(This range is subject to future update)

For this document, I'll call 20/10 as a 20 main attribute, 10 attack scroll.

For example, as a warrior, they will try to generate SCS as close as Str20/Att10 as possible.

From the damage formula, we can know that there is a mathematical relationship, regarding the increase in power relative to attribute vs increase in attack.

As player wants to get as perfect stat as possible, during progression resources are limited. Each scroll generation is expensive and requires long time of farming. Therefore, people want to optimize how much gain is from an SCS with a certain combination (e.g. 20/9 vs 18/10)

## Probability, opportunity cost and expected value

Everyone wants to obtain 20/10 scroll, but the chance of getting one is `1/11 * 1/6 = 1/77` or `1.3%`. That means if one SCS cost 10,000 PP, on average you need 770,000 PP.

If you accept a slight imperfection and aim for 17/10 or above, the average cost becomes significantly lower as chance becomes `4/11 * 1/6 = 2/33` or `6.1%`, on average you need 165,000 PP, which is 4 times cheaper.

Each gear pieces require at least 10 or more scrolls to upgrade to maximum. And there are often multiple pieces that require the same SCS at different stage of progression.

The conflict is:
- Accepting lower bar means you can upgrade much earlier and cheaper, and farm faster with the stronger gear piece
- However, imperfection means you need to redo the whole step and scroll again with perfect scrolls later on, making all PP used beforehand wasted
- Striking for perfect on the first try makes sure all PP not wasted. However, it is significantly harder to get perfect SCS, as probability tells.

Therefore, people need to strike for balance between upgrading now vs chasing for perfection.

## Attribute vs Attack

As the chance of getting a 20/10 scroll is significantly low, people often decide should they scroll with a SCS with slighly lower than perfect range, since the scrolling count on an item is limited and scrolling is permanant on an item.

- Should I scroll 16/10 or 18/9?

- Should I scroll 18/10 or 20/9?

- How much gain can I get from this 16/9 compared with 18/8?

- I have 100,000 PP left to spent. When should I stop generating SCS if I want to get the maximum out of remaining?
  
And we have no official resources for this information. Therefore, we discovered the mathematical formula of damage calculation, included in `FORMULA.MD`.

We can make an optimization tool to calculate what scroll is the "best" based on current stats a character has, and the targetted PP to be spent to generate SCS for upgrade.

A matrix can be done between attribute and attack to demonstrate how much damage is gained for a combination of attribute / attack.