import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { haptic } from '@/haptics';
import type { QuizQuestion, QuizState } from '@/quiz';
import { colors, font, habitat, line } from '@/theme';

const green = habitat.forest;

/**
 * One quiz question. A wrong choice greys out and the hint appears; the right
 * one turns green with its explanation and a Next button. Mistakes never
 * restart anything.
 */
export function QuizCard({
  question: q,
  number,
  total,
  state,
  onAnswer,
  onNext,
}: {
  question: QuizQuestion;
  number: number;
  total: number;
  state: QuizState;
  onAnswer: (choice: number) => void;
  onNext: () => void;
}) {
  const explaining = state.status === 'explaining';

  function choose(i: number) {
    haptic(i === q.answerIndex ? 'success' : 'light');
    onAnswer(i);
  }

  return (
    <View style={{ gap: 14 }}>
      <Text style={styles.count}>
        Question {number} of {total}
      </Text>
      <Text style={styles.question}>{q.question}</Text>

      <View style={{ gap: 10 }}>
        {q.choices.map((c, i) => {
          const tried = state.wrong.includes(i);
          const right = explaining && i === q.answerIndex;
          const disabled = explaining || tried;
          return (
            <Pressable
              key={`${i}-${c}`}
              onPress={() => choose(i)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityState={{ disabled, selected: right }}
              accessibilityLabel={`${c}${tried ? ', not this one' : ''}${right ? ', right answer' : ''}`}
            >
              {({ pressed }) => (
                <View
                  style={[styles.edge, { backgroundColor: right ? green.deep : line, paddingTop: pressed ? 2 : 0, paddingBottom: pressed ? 2 : 4 }]}
                >
                  <View
                    style={[
                      styles.choice,
                      right && { backgroundColor: green.main, borderColor: green.main },
                      tried && styles.tried,
                      explaining && !right && styles.dim,
                    ]}
                  >
                    <Text style={[styles.choiceText, right && { color: colors.onDark }, tried && { color: colors.muted }]}>{c}</Text>
                    {right ? <Icon name="check" size={22} color={colors.onDark} /> : null}
                    {tried ? <Icon name="close" size={20} color={colors.faint} /> : null}
                  </View>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {!explaining && state.wrong.length > 0 ? (
        <View style={styles.hint} accessibilityLiveRegion="polite">
          <Icon name="bulb" size={22} color={colors.goldInk} />
          <Text style={styles.hintText}>
            <Text style={styles.hintLead}>Not quite. </Text>
            {q.hint}
          </Text>
        </View>
      ) : null}

      {explaining ? (
        <>
          <View style={styles.explain} accessibilityLiveRegion="polite">
            <Text style={styles.explainLead}>That's right!</Text>
            <Text style={styles.explainText}>{q.explanation}</Text>
          </View>
          <Button label={number === total ? 'Finish' : 'Next question'} onPress={onNext} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  count: { fontFamily: font.extrabold, fontSize: 14, color: colors.primaryDark },
  question: { fontFamily: font.display, fontSize: 24, lineHeight: 30, color: colors.ink },
  edge: { borderRadius: 20 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 60,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: line,
    backgroundColor: colors.card,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  choiceText: { flex: 1, fontFamily: font.title, fontSize: 18, lineHeight: 23, color: colors.ink },
  tried: { backgroundColor: colors.cardAlt, borderColor: colors.cardAlt },
  dim: { opacity: 0.55 },
  hint: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: colors.goldTint, borderRadius: 18, padding: 14 },
  hintText: { flex: 1, fontFamily: font.semibold, fontSize: 16, lineHeight: 23, color: colors.inkSoft },
  hintLead: { fontFamily: font.extrabold, color: colors.ink },
  explain: { backgroundColor: green.tint, borderRadius: 18, padding: 14, gap: 4, borderBottomWidth: 4, borderBottomColor: green.main },
  explainLead: { fontFamily: font.display, fontSize: 19, color: green.ink },
  explainText: { fontFamily: font.semibold, fontSize: 16, lineHeight: 23, color: colors.inkSoft },
});
