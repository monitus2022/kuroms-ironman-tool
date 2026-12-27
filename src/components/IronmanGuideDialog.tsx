import { useEffect, useRef } from 'react';
import type { TabKey } from '../domain/types';

interface IronmanGuideDialogProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: TabKey) => void;
}

const GUIDE_SECTIONS = [
  { id: 'ironman-what', label: '1. What is Ironman?' },
  { id: 'ironman-qol', label: '2. Ironman QoL & features' },
  { id: 'ironman-hardcore', label: '3. Hardcore Ironman' },
  { id: 'ironman-pros-cons', label: '4. Pros and cons' },
  { id: 'ironman-suited', label: '5. Who is Ironman for?' },
  { id: 'ironman-next', label: "6. What's next?" },
  { id: 'ironman-jobs', label: '7. Which job should I play?' },
] as const;

const IRONMAN_PROS = [
  'Solo progression. Play at any pace, without needing to rush for endgame content.',
  'Speedy progression up to Empress with Boss ETC exchange support.',
  'Very easy to swap jobs to try, since Hyper skills and Lv40 tokens can be exchanged in 1 click.',
  'Solo boss fights, so no communication or group strategy is needed. Your boss, your loot — all loot is yours!',
  'Sense of accomplishment: every piece of gear and upgrade is farmed or made by your own hands.',
];

const IRONMAN_CONS = [
  'Less social interaction. You cannot join a party to grind together or kill bosses together. You can still chill with others in FM or talk in guild chat.',
  'No leech available. You cannot use the common "get leech to lv250" strategy. You have to level up your first character without a boost or the 4x EXP buff.',
  'No help available in bosses. If you get stuck in a boss fight, no one can help or carry you. You have to figure it out yourself.',
  'Grind heavy. You cannot skip any step of progression. To make a piece of gear, you have to do every step: kill the boss for boss ETCs, grind regional ETCs for upgrades, and grind PP for scrolls. You cannot just buy a finished product from the Free Market.',
  'PP starved. Regular players have ways to earn PP outside grinding, such as selling Vote Points or NX to fund gear, or selling unwanted Hypers or tokens. Once an Ironman finishes with a type of ETC, extras go to waste and cannot be sold for PP. Old replaced gear (for example an old CHT necklace) cannot be sold to other players and rots in storage.',
];

const PLAY_IRONMAN_IF = [
  'You prefer to play solo or with a small group of friends most of the time.',
  'You dislike public play where you may be blamed or verbally abused for mistakes in boss fights.',
  'You want clear progression steps. When trading, most people suggest skipping the early game and getting leeched to endgame. If you do not like getting boosted, Ironman lets you build your character from zero to hero.',
  'You want to progress at your own pace. In regular servers, if you fall behind (for example, AFK for a month), it can be hard to find players for older bosses at minimum DPM, since stronger players prefer fewer people sharing loot. In Ironman, you can do bosses whenever you are ready — they are always relevant to your progression.',
  'You are a job addict and want to try different jobs, since Hyper skills and Lv40 tokens can be swapped easily.',
  'You want to play non-meta jobs that are not welcome in regular parties. Every job is feasible in Ironman thanks to the powerful @buffme command!',
];

const SKIP_IRONMAN_IF = [
  'You prefer party or public lobby play, like the old-school 6-man Zakum experience with random players.',
  'You want to play the stock exchange and flip items in the markets.',
  'You want to level up fast — party grinding is almost always more efficient than Ironman.',
  'You want to deeply progress different jobs with different stats. Changing jobs within your base class is easy in Ironman (for example, Bow Master → Marksman share most gear), but switching to a job with completely different stats means suffering SCS from the beginning.',
  'You like to help newer players. Ironman players cannot help others in boss fights or give out free items.',
  'You are not confident in boss fights. As Kuro releases harder and harder bosses, if you cannot handle bosses on your own, you can get stuck in progression.',
];

const JOB_GROUPS = [
  {
    attribute: 'STR',
    groups: [
      'Warriors: Explorer (Hero, Paladin, Dark Knight), Dawn Warrior, Aran, Demon Slayer',
      'Melee Pirates: Buccaneer, Thunder Breaker, Shade',
    ],
  },
  {
    attribute: 'DEX',
    groups: [
      'Archers: Explorer (Bow Master, Marksman, Pathfinder), Wind Archer, Mercedes, Wild Hunter',
      'Ranged Pirates: Corsair, Cannoneer, Mechanic',
    ],
  },
  {
    attribute: 'INT',
    groups: ['Explorer (I/L, F/P, Bishop), Blaze Wizard, Luminous, Battle Mage'],
  },
  {
    attribute: 'LUK',
    groups: ['Explorer (Night Lord, Shadower, Dual Blade), Night Walker, Phantom, Xenon'],
  },
] as const;

export function IronmanGuideDialog({
  open,
  onClose,
  onNavigate,
}: IronmanGuideDialogProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const jumpToSection = (sectionId: string) => {
    const target = scrollRef.current?.querySelector<HTMLElement>(`#${sectionId}`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      className="docs-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="docs-panel guide-panel ironman-guide-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ironman-guide-title"
      >
        <div className="docs-header">
          <div>
            <h2 id="ironman-guide-title">Should you play Ironman?</h2>
            <p>Read before you start · Last updated 19 Dec 2026</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="icon-button docs-close"
            aria-label="Close Ironman guide"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="ironman-guide-scroll" ref={scrollRef}>
          <div className="ironman-guide-layout">
            <nav className="ironman-guide-toc" aria-label="Ironman guide sections">
              <p className="ironman-guide-toc-title">On this page</p>
              {GUIDE_SECTIONS.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  className="ironman-guide-toc-link"
                  onClick={() => jumpToSection(section.id)}
                >
                  {section.label}
                </button>
              ))}
            </nav>

            <div className="ironman-guide-content">
              <div className="ironman-guide-tldr">
                <span className="ironman-guide-tldr-label">TL;DR</span>
                <p>
                  Ironman is best for players who dislike the friction of public play and
                  trading, and want to enjoy their own pace of progression as a solo player
                  or with a small group of friends.
                </p>
              </div>

              <section
                id="ironman-what"
                className="ironman-guide-section"
                aria-labelledby="ironman-what-title"
              >
                <h3 id="ironman-what-title">1. What is Ironman mode?</h3>
                <ul>
                  <li>
                    Ironman mode is a special challenge option when you start your character.
                  </li>
                  <li>
                    You need to opt in at Lv.1 and cannot quit once you reach Lv.50.
                  </li>
                  <li>
                    Ironman players are not allowed to:
                    <ol>
                      <li>Party / trade with any players, regular or Ironman.</li>
                      <li>
                        Loot items on the ground that are dropped by mobs killed by other
                        players.
                      </li>
                    </ol>
                  </li>
                  <li>
                    The only &ldquo;party&rdquo; scenario is a limited amount of PQs like CWKPQ
                    and GPQ.
                  </li>
                  <li>
                    Therefore, Ironman players have to attempt all bosses on their own. All
                    loot is yours as well.
                  </li>
                  <li>
                    All currencies, including mesos and PP, and items are separated from
                    regular servers. You cannot transfer items between your regular and
                    Ironman characters. Even NX items, vote points, and event items are
                    separate.
                  </li>
                  <li>
                    However, you can transfer items within your own Ironman characters using
                    the storage system and Mr. Kim NPC.
                  </li>
                  <li>
                    Quest buddy can only be formed between Ironman + Ironman, or regular +
                    regular.
                  </li>
                </ul>
                <p className="ironman-guide-analogy">
                  If you have played Global MapleStory, this is equivalent to its
                  Reboot/Heroic server, or Ironman from OSRS and SSF from PoE.
                </p>

                <h4 className="ironman-guide-subheading">Group Ironman</h4>
                <p>
                  There is a special Group Ironman mode you can choose if you want to enjoy it
                  with friends:
                </p>
                <ul>
                  <li>
                    Non-Ironman characters must be Lv. 2 or below to join. Already-Ironman
                    characters can create a group up to Lv. 10 or join one below Lv. 10 in the
                    Free Market. The group leader can invite/remove members and pass
                    leadership. <em>A group can have up to 6 Ironman characters.</em>
                  </li>
                  <li>
                    You can party, run PQs and boss expeditions, and share items/mesos only
                    with members of your own Ironman group.
                  </li>
                  <li>You cannot quit Group Ironman, nor return as solo Ironman!</li>
                </ul>
              </section>

              <section
                id="ironman-qol"
                className="ironman-guide-section"
                aria-labelledby="ironman-qol-title"
              >
                <h3 id="ironman-qol-title">2. Special features / QoL for Ironman</h3>
                <h4 className="ironman-guide-subheading">Battle</h4>
                <ol>
                  <li>
                    <code>@buffme</code> provides most common party buffs including Sharp
                    Eyes, Holy Symbol, Speed Infusion, Holy Shield, and a lot more.
                  </li>
                  <li>
                    For all boss fights and expeditions, the 1/6 HP option gives the same loot
                    as the 6/6 option. This balances the fact that Ironman only has 1/6 DPM of
                    a regular party.
                  </li>
                  <li>
                    We can learn specific job skills from Sasuke, the Ironman NPC. The most
                    important one is <code>Power Crash</code> from Warrior to deal with boss
                    mechanics.
                  </li>
                  <li>
                    Damage reflect does not kill you even when you hit the boss during its
                    duration. In a later update, damage reflect is no longer applied to
                    Ironman boss fights!
                  </li>
                  <li>
                    For event battles, most of the time an Ironman-specific mode is designed,
                    so you get the full bonus despite entering as a solo player.
                  </li>
                </ol>

                <h4 className="ironman-guide-subheading">Items</h4>
                <ol>
                  <li>
                    All boss ETCs and gear up to Von Leon can be exchanged in 1 click from the
                    Sasuke NPC, assuming you have defeated that boss beforehand. In other
                    words, once you defeat a boss like Chaos Horntail, you can exchange a few
                    more CHT necklaces and scrolls to upgrade it to maximum instantly. This
                    does not apply to Empress or later bosses.
                  </li>
                  <li>
                    Pity mechanism for PQ: CWKPQ and Evolution Lab gacha boxes have a 1%
                    chance to give special rewards. Since we cannot buy those rare rewards
                    directly from other players, a pity mechanism guarantees those rewards
                    once you run enough runs.
                  </li>
                  <li>
                    Pity mechanism for scrolls: super rare scrolls like Ruin&apos;s glove
                    scroll, Forest&apos;s earring scroll, and Tyrant&apos;s glove scroll can be
                    exchanged directly using regional ETCs.
                  </li>
                  <li>
                    Hyper skill token and Lv40 skill ETC exchange: we can easily exchange our
                    Hyper skills and Lv40 skill ETCs to another job through the Sasuke NPC.
                  </li>
                  <li>
                    Ores exchange: we can 1:1 exchange any type of ore to any type, since we
                    cannot trade.
                  </li>
                  <li>
                    Superior Box: we have a chance to obtain Naricain pot / Cheese from gacha
                    boxes, since we cannot buy them from CWKPQ runners.
                  </li>
                </ol>
              </section>

              <section
                id="ironman-hardcore"
                className="ironman-guide-section"
                aria-labelledby="ironman-hardcore-title"
              >
                <h3 id="ironman-hardcore-title">
                  3. What is &ldquo;Hardcore&rdquo; Ironman?
                </h3>
                <ul>
                  <li>
                    Every Ironman character starts as &ldquo;Hardcore&rdquo; by default; you
                    cannot choose &ldquo;Softcore&rdquo; or &ldquo;Normal&rdquo; Ironman.
                  </li>
                  <li>
                    Any deaths <strong>outside expeditions</strong> will strip your Hardcore
                    status. Your death count is shown on your character info.
                  </li>
                  <li>
                    Even dying 6 times inside Magnus will not affect your death count, so you
                    will not lose Hardcore status.
                  </li>
                  <li>
                    A dead Hardcore Ironman becomes a regular Ironman, which is reflected on
                    the Ironman medal.
                  </li>
                </ul>
                <p className="ironman-guide-note">
                  <strong>The most important thing:</strong> &ldquo;Hardcore&rdquo; means
                  nothing beyond a status to brag about. It has no special bonus, and it is
                  not a separate game mode!
                </p>
              </section>

              <section
                id="ironman-pros-cons"
                className="ironman-guide-section"
                aria-labelledby="ironman-pros-cons-title"
              >
                <h3 id="ironman-pros-cons-title">
                  4. Pros and cons of Ironman, compared with regular
                </h3>
                <div className="ironman-guide-split">
                  <div className="ironman-guide-side ironman-guide-pros">
                    <h4 className="ironman-guide-side-title">
                      <span className="ironman-guide-mark ironman-guide-check" aria-hidden="true">
                        ✓
                      </span>
                      Pros
                    </h4>
                    <ol>
                      {IRONMAN_PROS.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ol>
                  </div>
                  <div className="ironman-guide-side ironman-guide-cons">
                    <h4 className="ironman-guide-side-title">
                      <span className="ironman-guide-mark ironman-guide-cross" aria-hidden="true">
                        ✕
                      </span>
                      Cons
                    </h4>
                    <ol>
                      {IRONMAN_CONS.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ol>
                  </div>
                </div>
                <p className="ironman-guide-note">
                  Group Ironman is similar to regular servers, except interactions are only
                  among your friends. Group members still enjoy the perks and QoL of Ironman
                  players.
                </p>
              </section>

              <section
                id="ironman-suited"
                className="ironman-guide-section"
                aria-labelledby="ironman-suited-title"
              >
                <h3 id="ironman-suited-title">
                  5. What kind of players are best suited for Ironman?
                </h3>
                <div className="ironman-guide-split">
                  <div className="ironman-guide-side ironman-guide-pros">
                    <h4 className="ironman-guide-side-title">
                      <span className="ironman-guide-mark ironman-guide-check" aria-hidden="true">
                        ✓
                      </span>
                      Play Ironman if you…
                    </h4>
                    <ul>
                      {PLAY_IRONMAN_IF.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="ironman-guide-side ironman-guide-cons">
                    <h4 className="ironman-guide-side-title">
                      <span className="ironman-guide-mark ironman-guide-cross" aria-hidden="true">
                        ✕
                      </span>
                      Do not play Ironman if you…
                    </h4>
                    <ul>
                      {SKIP_IRONMAN_IF.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              <section
                id="ironman-next"
                className="ironman-guide-section"
                aria-labelledby="ironman-next-title"
              >
                <h3 id="ironman-next-title">6. OK, I&apos;m interested — what&apos;s next?</h3>
                <p>
                  If you want to know more, you can join the Ironman Guild (yes, literally
                  called Ironman). It has detailed guides specific to Ironman mode and many
                  experienced Ironman players who can answer your questions.
                </p>
                <p>
                  Create a new character, accept the Ironman challenge from Sasuke, and apply
                  for the guild!
                </p>
              </section>

              <section
                id="ironman-jobs"
                className="ironman-guide-section"
                aria-labelledby="ironman-jobs-title"
              >
                <h3 id="ironman-jobs-title">7. Which class / job should I play?</h3>
                <p>
                  This assumes you are asking as a solo Ironman. If you are in Group Ironman,
                  discuss it with your members.
                </p>
                <p>
                  In theory, if you want to min-max and optimize, you should play jobs with as
                  little party buff as possible, since <code>@buffme</code> may include them
                  and job balance revolves around regular game mode. For example, a Bow
                  Master has Sharp Eyes that accounts for party DPM when the game developers
                  decide the numbers. That is why Night Lord and Night Walker are popular:
                  they are the ultimate &ldquo;selfish&rdquo; DPS and benefit the most from{' '}
                  <code>@buffme</code>.
                </p>
                <p>
                  However, blindly chasing DPM is never a good idea, since job skills can
                  change and new systems can be implemented. Pick the base class that
                  interests you the most!
                </p>
                <ul>
                  <li>If you like playing a mage, pick any magician to start!</li>
                  <li>If you like shooting arrows, pick any bowman!</li>
                  <li>If you like swords or big weapons, pick any warrior!</li>
                </ul>
                <p>
                  As Ironman you can transfer Hypers around in 1 click, so picking Hero vs
                  Paladin does not matter — <strong>you share every gear except weapons</strong>.
                  What matters is that you love the class fantasy and will be motivated to
                  push for progression!
                </p>
                <p>
                  One more thing to consider: as you enter mid-game progression, you will be
                  using <strong>Superior Chaos Scroll (SCS)</strong> to enhance most of your
                  gear. This scroll only has 2 values: 1 attribute (STR/DEX/INT/LUK) and 1
                  Watt / Matt. Once you reach this stage, you are basically focusing on 1
                  attribute for your progression, since Ironman has to spend PP on scrolls
                  only and cannot buy finished gear from players.
                </p>
                <p>Here is the current list of jobs for each attribute:</p>
                <div className="ironman-guide-jobs">
                  {JOB_GROUPS.map((group) => (
                    <div className="ironman-guide-job-group" key={group.attribute}>
                      <h4>{group.attribute}</h4>
                      <ul>
                        {group.groups.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>

              <section className="ironman-guide-cta" aria-label="Plan your Ironman">
                <div>
                  <h3>Ready to plan your Ironman?</h3>
                  <p>
                    Use SCS Optimizer to plan Superior Chaos Scroll rolls, or Character Lookup
                    to review gear progression.
                  </p>
                </div>
                <div className="ironman-guide-cta-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => onNavigate('scs')}
                  >
                    Open SCS Optimizer
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => onNavigate('characterInfo')}
                  >
                    Character Lookup
                  </button>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
