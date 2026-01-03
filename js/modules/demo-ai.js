const KB = [
  {
    keys: ['kcl','kirchhoff current','node'],
    title: 'Kirchhoff’s Current Law (KCL)',
    answer: `KCL says: **Sum of currents entering a node = sum of currents leaving**.

Example:
If 2A and 3A enter a node, and one branch leaves with 4A, the other leaving current is:
(2 + 3) - 4 = **1A**

Next steps:
- Practice node equations on 3–5 circuits.
- Combine with Ohm’s law and current division.`
  },
  {
    keys: ['kvl','kirchhoff voltage','loop'],
    title: 'Kirchhoff’s Voltage Law (KVL)',
    answer: `KVL says: **Sum of voltage drops around a closed loop = 0**.

Example:
10V source, series resistors 2Ω and 3Ω:
I = 10 / (2+3) = **2A**
Drops: V2Ω=4V, V3Ω=6V → 4 + 6 = 10 ✅

Next steps:
- Do mesh analysis questions from series.`
  },
  {
    keys: ['fourier','fft','frequency domain'],
    title: 'Fourier Transform (intuition)',
    answer: `Fourier transform converts a signal from time domain to frequency domain.

Intuition:
Any signal can be expressed as a sum of sinusoids.

Quick tip:
- Periodic → Fourier series
- Aperiodic → Fourier transform

Next steps:
- Learn common transform pairs (rect ↔ sinc).
- Practice properties: time shift, scaling, convolution.`
  },
  {
    keys: ['oop','class','object','inheritance','polymorphism'],
    title: 'OOP quick guide',
    answer: `OOP basics:
- **Class**: blueprint
- **Object**: instance
- **Encapsulation**: hide internal state
- **Inheritance**: reuse/extend
- **Polymorphism**: same interface, different behavior

Example:
Base class \`Shape\`, derived \`Circle\`, \`Rect\`; each overrides \`area()\`.

Next steps:
- Practice virtual functions & constructors.`
  },
  {
    keys: ['pointer','malloc','segfault'],
    title: 'Pointers (C/C++)',
    answer: `A pointer stores the **address** of a variable.

Common crash:
- Using uninitialized pointer
- Accessing freed memory
- Out of bounds

Rule:
Initialize pointers, and prefer smart pointers in C++.

Next steps:
- Practice pointer arithmetic and array relation.`
  },
  {
    keys: ['flip-flop','jk','sr','d flip','t flip'],
    title: 'Flip-Flops (Digital Logic)',
    answer: `Flip-flops store 1 bit of memory.
- D FF: Q(next)=D
- JK: like SR but no invalid state (toggle when J=K=1)
- T: toggles when T=1

Next steps:
- Build state tables and timing diagrams.`
  },
];

export function answerDemo(question){
  const q = (question || '').toLowerCase();
  for (const item of KB){
    if (item.keys.some(k => q.includes(k))) return { title: item.title, text: item.answer };
  }
  return {
    title: 'Demo AI',
    text:
`I’m in **Demo mode** right now.
Try asking with ECE keywords like:
- KCL / KVL
- Fourier / FFT
- Flip-flop
- OOP / pointers

If you want real AI later:
Go to Settings → AI → connect OpenAI or LM Studio.`
  };
}
