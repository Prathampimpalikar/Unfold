/** Shared UNFOLD brand, palette, font and image tokens. */
export const theme = {
  brand: {
    name: "UNFOLD",
    logo: {
      text: "UNFOLD",
      imageSrc: null as string | null,
      imageAlt: "UNFOLD",
      mark: "✳",
    },
    tagline: "Discover What's Within.",
  },
  colors: {
    bone: "#F2F0E8",
    paper: "#FAF9F5",
    ink: "#181816",
    muted: "#686760",
    acid: "#DDF47A",
    orange: "#F07145",
    orangeInk: "#A93F26",
    lavender: "#C9BDF2",
    line: "#D8D5CB",
    white: "#FFFFFF",
    error: "#A43B2A",
    success: "#286A45",
  },
  fonts: {
    sans: "var(--font-manrope)",
    serif: "var(--font-instrument)",
  },
  images: {
    hero: {
      src: "/images/coffee-discover.png",
      alt: "Three cups of latte art shared around a wooden café table",
      artDirection: "The user-supplied coffee-sharing photo used as the hero image.",
    },
    heroMoments: [
      {
        src: "/images/event-conversation.jpeg",
        alt: "Friends sharing drinks and conversation at an evening gathering",
      },
      {
        src: "/images/event-workshop.png",
        alt: "A small group sharing ideas in a bright workshop space",
      },
      {
        src: "/images/event-talk.png",
        alt: "Attendees gathered for a community talk and discussion",
      },
      {
        src: "/images/event-networking.jpeg",
        alt: "Guests chatting together at a warmly lit social event",
      },
      {
        src: "/images/event-discussion-circle.jpeg",
        alt: "A small group sharing ideas in a creative studio",
      },
      {
        src: "/images/event-community-talk.jpeg",
        alt: "Guests listening and talking together at a community gathering",
      },
    ],
    discover: {
      src: "/images/coffee-discover.png",
      alt: "Three cups of latte art shared around a wooden café table",
      artDirection: "Coffee photo supplied by the user for the Discover experience.",
    },
    explore: {
      src: "/images/coffee-explore.png",
      alt: "A collection of handcrafted latte art cups arranged on a café table",
      artDirection: "Coffee photo supplied by the user for the Explore experience.",
    },
    connect: {
      src: "/images/connect-placeholder.jpg",
      alt: "Six young adults laughing together over coffee in a courtyard at golden hour",
      artDirection:
        "Replace with a 3:2 circular group photograph. Genuine laughter, no name tags or corporate poses, golden-hour warmth.",
    },
    host: {
      src: "/images/host-placeholder.jpg",
      alt: "Placeholder portrait of the UNFOLD host",
      artDirection:
        "Replace with the real host's 4:5 editorial portrait. Relaxed, approachable, warm ivory background; do not crop the face.",
    },
  },
  contact: {
    email: "hello@unfold.example",
    instagram: "https://www.instagram.com/",
    instagramLabel: "Instagram",
  },
  motion: {
    slowZoom: 1.08,
    revealDistance: 28,
  },
} as const;

export type Theme = typeof theme;
