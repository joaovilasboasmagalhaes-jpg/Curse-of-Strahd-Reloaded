---
name: session-prep
description: The DM's step-by-step pipeline for preparing a session, and where prep files live. Use when prepping, planning or scoping an upcoming session, deciding what to prepare, checking whether prep is done, or creating a session's prep file.
---
# Session prep

The DM's pipeline is in [pipeline.md](./pipeline.md). **When prepping a session, strictly follow the structure established there:** work through steps 1-6 in order, do exactly what each step says, meet its `Done when` criteria before moving on, and do not skip, merge, reorder or invent steps. Stop at the "lock" point (step 3) for redesign. Stop preparing when the final check is all ticked.

## Working Across Turns

Treat prep as one continuous, phased collaboration. Stay on the current pipeline step across turns, using its rules and `Done when` criteria without asking the DM to repeat them. Once those criteria are met, mark the step complete, announce the transition, and continue to the next step without requiring another command or permission to advance. Pause when the DM asks; campaign-edit approval is still required independently. If new information reopens a completed step, address it without restarting the whole pipeline.

## Step 2: DM-led Question and Task Register

Before assembling the list, read all potentially relevant material within the agreed session scope, including surrounding campaign sections, cited original passages, relevant logs, reminders, player files, and rules. This reading belongs to step 2, not a new step. Step 2 establishes the questions and tasks; answers and execution belong later in the pipeline.

Consult the personalized skills for all five current characters during this reading: [Agni](../player-agni/SKILL.md), [Caspian](../player-caspian/SKILL.md), [Grim](../player-grim/SKILL.md), [Ivan](../player-ivan/SKILL.md), and [Sister Elga](../player-sister-elga/SKILL.md). Use their current sources to identify possible connections to the scoped material, reading deeper where relevant. Apply useful insights during resolution and scene design in steps 3-4; no connection or separate spotlight is required for every character. If joining prep at a later step, briefly consult any of the five not yet considered for that session, then apply relevant insights without restarting or reopening a completed step solely for this check.

The DM normally fills most of the list while reading the campaign sequentially. Organize it under the scoped campaign section headings in campaign order, with a separate general/before-session heading for cross-cutting items. The agent may seed entries from chat, previous sessions, reminders, or reading, but must wait for the DM to confirm the list is ready before completing step 2.

**Section 2 is only the question/task register.** Put each question or task there once, with its stable session-wide ID (`Q001`, `Q002`, etc.) and the DM's wording preserved verbatim. New entries always get the next unused number, even under an earlier heading; never renumber or reuse IDs. Do not put answers, decisions, resolutions, deferrals, execution notes, or follow-through metadata in Section 2. Do not later annotate or update its entries with outcomes.

Put answers and decisions in Section 3, and execution plans or outcomes in the relevant later section (4, 5, or 6). Reference the originating ID there; record a deferral or decline in Section 3. Assigning a task is not completing it. Before lock, every ID must be resolved, routed, or explicitly deferred/declined by the DM with a reason, with no unresolved decision affecting the locked material. Before the final check, audit every ID against its outcome in Sections 3-6; never move that outcome back into Section 2.

## Living History and Foreshadowing

Apply the workspace's living history and foreshadowing guidance within the pipeline: during step 2, consult relevant `_other/story_concepts/` notes when a seed or payoff connects to the scoped material, and briefly suggest useful opportunities to the DM. Step 2 identifies questions and tasks; develop suitable ideas with the DM in steps 3-4. If the DM asks to preserve an idea, record it in a relevant campaign concept without treating it as integrated or automatically adding it to the session. Look ahead only as far as needed to find useful connections; campaign edits still require the DM's approval.

## Where things live

| Item | Path | Fixed? |
|---|---|---|
| Session log (what happened) | `sessions/Session N/log.md` | Yes, history |
| Session prep (the plan and accepted decisions) | `sessions/Session N/prep.md` | Explicitly DM-accepted lore, especially in Section 3, is established; other material is a mutable plan |

For prep technique and running advice, see `dm-craft/books/lazy-dm.md` and `gameplay-guide.md`. Where they conflict with the pipeline, the pipeline wins.

Prep files start at Session 8. Sessions 1-7 have logs only. Once a session is played, its prep is a historical plan. The log wins on any conflict.

For campaign-lore contradictions, use this priority: session logs > campaign files (including arc notes) > lore explicitly accepted in session prep. Read relevant prep for accepted lore even when campaign files do not repeat it. Questions, speculation, source context, unapproved ideas, and planned scenes or future outcomes that have not played out are not established facts. Preserve the existing protections for fixed player backstories.

## prep.md format

Create it from this skeleton and tick the pipeline steps as they finish:

```markdown
# Session N prep

**Status:** scoping | reading | locked | designed | table-ready | played
**Starts:** <where and in-world date> · **Length:** <hours>

## 1. Scope
## 2. Open questions and desired changes
### Reading coverage
Material read within scope, including relevant surrounding material.
### General / before-session
- **Q001** <question or task, preserving the DM's exact wording>
### <Scoped campaign section heading, repeated in campaign order>
- **Q002** <question or task, preserving the DM's exact wording>
## 3. Resolved and adapted (lock)
Answers, decisions, deferrals, and declined items by Q-ID; route execution tasks to steps 4-6.
## 4. Session design
Scenes, NPCs, clues, branches, with originating Q-IDs where applicable. DM-only material is marked.
### Combats
Each significant fight: objective or what players react to, expected rounds.
### Urn glow warnings
Per scene, undead within 300 feet of Elga, or "none".
### Blood Sense warnings
Per scene involving Agni, especially ambushes or hidden creatures: living creatures within 30 feet (even behind total cover or invisible), distances and when they enter or leave range, or "none". Mark "DM: Agni's Blood Sense: check thirst stage/activation; tell the player if active".
## 5. Table prep
Foundry, maps, tokens, props, music, with originating Q-IDs where applicable.
## 6. Study and practice
Record practice outcomes by Q-ID; audit every step 2 entry before the final check.
## Final check
- [ ] Story  - [ ] Players  - [ ] Play  - [ ] Combat  - [ ] Table  - [ ] Me
```

## Rules

- Every scene, fight, reward and NPC choice is checked against the `session-rules` skill.
- Check Agni's Blood Sense against `players/agni/vampire_details.md`: always active and unsuppressible while Thirsty; Composed activates it with a bonus action for 1 minute, Sated with an action for 10 minutes. If stage or activation is unknown, keep scene warnings conditional. Active Blood Sense reveals living creatures' exact locations, bloodied status and which has the lowest current HP, not appearance or identity. Do not equate it with sight, detect nonliving creatures such as undead, or automatically rule surprise for the whole party.
- Steps 2-3 use `campaign-state`, `timeline`, `cartographer` and `npcs`; step 4 fights use `combat`.
- When designing a multi-character scene in step 4, use the character-by-character method in `npcs` within the active agent's delegation permissions. Keep it within the existing pipeline and preserve player agency.
- Use `dnd-rules` within the existing steps: scan for fitting published mechanics in steps 2-3, resolve adoption questions before lock, include approved procedures and book citations with step 4 scenes, and study them in step 6. Suggest useful lesser-known rules without adding steps or reopening locked design merely to add an option.
- Do not prepare more than the session can reasonably reach.
- During prep, do not edit session logs. Record desired campaign-source changes in step 2; in step 3, apply relevant edits to campaign files once the DM agrees, and note the files and outcome in `prep.md`.
