package com.example.model

import kotlin.random.Random

/**
 * Brain & Game Skill Quiz Mode models.
 * 100% offline-first: combines a rich curated family-friendly question bank
 * (Logic, Science/Space, World Explorer, Vsmart Game Skill Lab) with infinite
 * procedural generators for Math Quest and Logic Number Patterns.
 */
enum class QuizCategory(val label: String, val shortLabel: String, val colorHex: Long) {
    MIXED("All Mix", "Mix", 0xFF7B61FF),
    MATH("Math Quest", "Math", 0xFF1A8FFF),
    LOGIC("Brain Logic", "Logic", 0xFFFF9F43),
    SCIENCE("Science", "Science", 0xFF1CB85A),
    WORLD("World Quiz", "World", 0xFF00B8D4),
    GAME_SKILL("Game Skill", "Skills", 0xFFFF6652)
}

enum class QuizDifficulty(val label: String, val coinReward: Int, val xpReward: Int) {
    EASY("Starter", 20, 15),
    MEDIUM("Smart", 35, 25),
    GENIUS("Genius", 55, 40)
}

data class QuizQuestion(
    val id: String,
    val category: QuizCategory,
    val difficulty: QuizDifficulty,
    val prompt: String,
    val options: List<String>,
    val correctIndex: Int,
    val hint: String,
    val rewardCoins: Int = difficulty.coinReward,
    val xpReward: Int = difficulty.xpReward
)

data class QuizStats(
    val totalCorrect: Int = 0,
    val totalAnswered: Int = 0,
    val currentStreak: Int = 0,
    val bestStreak: Int = 0,
    val brainXp: Int = 0,
    val level: Int = 1
) {
    val accuracyPercent: Int
        get() = if (totalAnswered <= 0) 0 else ((totalCorrect * 100f) / totalAnswered).toInt().coerceIn(0, 100)

    val xpIntoLevel: Int get() = brainXp % XP_PER_LEVEL
    val xpProgress: Float get() = (xpIntoLevel.toFloat() / XP_PER_LEVEL).coerceIn(0f, 1f)

    companion object {
        const val XP_PER_LEVEL = 120
    }
}

data class QuizFeedback(
    val selectedIndex: Int,
    val isCorrect: Boolean,
    val coinsEarned: Int,
    val xpEarned: Int,
    val bonusNote: String? = null
)

object QuizBank {
    private var procCounter = 1

    fun pickDifficultyForLevel(level: Int, streak: Int): QuizDifficulty = when {
        level >= 4 || streak >= 5 -> QuizDifficulty.GENIUS
        level >= 2 || streak >= 2 -> QuizDifficulty.MEDIUM
        else -> QuizDifficulty.EASY
    }

    fun nextQuestion(
        category: QuizCategory,
        difficulty: QuizDifficulty,
        excludeId: String? = null
    ): QuizQuestion {
        val targetCat = if (category == QuizCategory.MIXED) {
            listOf(
                QuizCategory.MATH,
                QuizCategory.LOGIC,
                QuizCategory.SCIENCE,
                QuizCategory.WORLD,
                QuizCategory.GAME_SKILL
            ).random()
        } else category

        return when (targetCat) {
            QuizCategory.MATH -> generateMathQuestion(difficulty)
            QuizCategory.LOGIC -> {
                if (Random.nextBoolean()) generatePatternQuestion(difficulty)
                else pickCurated(QuizCategory.LOGIC, excludeId)
            }
            else -> pickCurated(targetCat, excludeId)
        }
    }

    private fun pickCurated(category: QuizCategory, excludeId: String?): QuizQuestion {
        val pool = curatedQuestions.filter { it.category == category && it.id != excludeId }
            .ifEmpty { curatedQuestions.filter { it.category == category } }
        val chosen = pool.random()
        // Shuffle options while updating correctIndex so kids learn concepts, not button positions!
        val correctText = chosen.options[chosen.correctIndex]
        val shuffled = chosen.options.shuffled()
        return chosen.copy(
            options = shuffled,
            correctIndex = shuffled.indexOf(correctText)
        )
    }

    private fun generateMathQuestion(difficulty: QuizDifficulty): QuizQuestion {
        val id = "math_${procCounter++}"
        return when (difficulty) {
            QuizDifficulty.EASY -> {
                val op = Random.nextInt(3)
                when (op) {
                    0 -> {
                        val a = Random.nextInt(6, 26)
                        val b = Random.nextInt(4, 19)
                        makeIntQuestion(id, QuizCategory.MATH, difficulty, "What is $a + $b?", a + b, "Count up from $a in steps of 5 and 1.")
                    }
                    1 -> {
                        val a = Random.nextInt(16, 40)
                        val b = Random.nextInt(5, 15)
                        makeIntQuestion(id, QuizCategory.MATH, difficulty, "You mined $a stones and used $b. How many are left?", a - b, "Subtract $b from $a.")
                    }
                    else -> {
                        val a = Random.nextInt(2, 7)
                        val b = Random.nextInt(3, 8)
                        makeIntQuestion(id, QuizCategory.MATH, difficulty, "$a chests each have $b coins. Total coins?", a * b, "Multiply $a groups of $b.")
                    }
                }
            }
            QuizDifficulty.MEDIUM -> {
                val op = Random.nextInt(3)
                when (op) {
                    0 -> {
                        val a = Random.nextInt(6, 13)
                        val b = Random.nextInt(4, 12)
                        makeIntQuestion(id, QuizCategory.MATH, difficulty, "What is $a × $b?", a * b, "Break $b into tens and ones.")
                    }
                    1 -> {
                        val ans = Random.nextInt(9, 25)
                        val b = Random.nextInt(7, 19)
                        val total = ans + b
                        makeIntQuestion(id, QuizCategory.MATH, difficulty, "Solve the missing block count: ? + $b = $total", ans, "Subtract $b from $total.")
                    }
                    else -> {
                        val a = Random.nextInt(4, 9)
                        val perRow = Random.nextInt(5, 10)
                        val extra = Random.nextInt(3, 12)
                        makeIntQuestion(id, QuizCategory.MATH, difficulty, "A wall has $a rows of $perRow bricks plus $extra on top. Total bricks?", a * perRow + extra, "First multiply $a × $perRow, then add $extra.")
                    }
                }
            }
            QuizDifficulty.GENIUS -> {
                val op = Random.nextInt(3)
                when (op) {
                    0 -> {
                        val d = Random.nextInt(4, 10)
                        val ans = Random.nextInt(7, 16)
                        val n = d * ans
                        makeIntQuestion(id, QuizCategory.MATH, difficulty, "Share $n Energy Cells equally into $d blasters. Each gets?", ans, "Think: $d × ? = $n.")
                    }
                    1 -> {
                        val a = Random.nextInt(12, 22)
                        val b = Random.nextInt(5, 10)
                        val c = Random.nextInt(8, 25)
                        makeIntQuestion(id, QuizCategory.MATH, difficulty, "Compute: ($a × $b) − $c", a * b - c, "Multiply inside the brackets first.")
                    }
                    else -> {
                        val s = Random.nextInt(5, 13)
                        makeIntQuestion(id, QuizCategory.MATH, difficulty, "A square castle floor is $s blocks wide. How many blocks cover the floor?", s * s, "Area of a square = side × side.")
                    }
                }
            }
        }
    }

    private fun generatePatternQuestion(difficulty: QuizDifficulty): QuizQuestion {
        val id = "pat_${procCounter++}"
        return when (difficulty) {
            QuizDifficulty.EASY -> {
                val start = Random.nextInt(2, 12)
                val step = Random.nextInt(2, 6)
                val s = List(4) { start + it * step }
                makeIntQuestion(
                    id, QuizCategory.LOGIC, difficulty,
                    "Find the next number: ${s.joinToString(", ")}, ?",
                    start + 4 * step,
                    "Notice it jumps by +$step every time."
                )
            }
            QuizDifficulty.MEDIUM -> {
                if (Random.nextBoolean()) {
                    val start = Random.nextInt(2, 5)
                    val s = listOf(start, start * 2, start * 4, start * 8)
                    makeIntQuestion(
                        id, QuizCategory.LOGIC, difficulty,
                        "Next in the doubling pattern: ${s.joinToString(", ")}, ?",
                        start * 16,
                        "Each number doubles (×2) the one before it!"
                    )
                } else {
                    val start = Random.nextInt(30, 50)
                    val step = Random.nextInt(3, 7)
                    val s = List(4) { start - it * step }
                    makeIntQuestion(
                        id, QuizCategory.LOGIC, difficulty,
                        "What comes next: ${s.joinToString(", ")}, ?",
                        start - 4 * step,
                        "It goes down by −$step each step."
                    )
                }
            }
            QuizDifficulty.GENIUS -> {
                val a = Random.nextInt(2, 6)
                val s = listOf(a, a + 2, a + 5, a + 9)
                makeIntQuestion(
                    id, QuizCategory.LOGIC, difficulty,
                    "Growing gap pattern: ${s.joinToString(", ")}, ?",
                    a + 14,
                    "The jump grows each time: +2, +3, +4, then +5!"
                )
            }
        }
    }

    private fun makeIntQuestion(
        id: String,
        cat: QuizCategory,
        diff: QuizDifficulty,
        prompt: String,
        answer: Int,
        hint: String
    ): QuizQuestion {
        val distractors = mutableSetOf<Int>()
        val spread = (diff.ordinal + 1) * 3
        while (distractors.size < 3) {
            val delta = listOf(-spread, -2, -1, 1, 2, 3, spread, spread + 2).random()
            val cand = (answer + delta).coerceAtLeast(0)
            if (cand != answer) distractors.add(cand)
        }
        val raw = (distractors.take(3) + answer).shuffled()
        return QuizQuestion(
            id = id,
            category = cat,
            difficulty = diff,
            prompt = prompt,
            options = raw.map { it.toString() },
            correctIndex = raw.indexOf(answer),
            hint = hint
        )
    }

    private val curatedQuestions = listOf(
        // --- BRAIN LOGIC ---
        QuizQuestion(
            "l1", QuizCategory.LOGIC, QuizDifficulty.EASY,
            "Which shape has 4 equal sides and 4 square corners?",
            listOf("Square", "Triangle", "Circle", "Pentagon"), 0,
            "Think of the face of a voxel block!"
        ),
        QuizQuestion(
            "l2", QuizCategory.LOGIC, QuizDifficulty.EASY,
            "If Red > Blue and Blue > Green, which color is the smallest?",
            listOf("Green", "Red", "Blue", "All same"), 0,
            "Follow the chain from biggest to smallest."
        ),
        QuizQuestion(
            "l3", QuizCategory.LOGIC, QuizDifficulty.MEDIUM,
            "What has keys that open no locks and makes music?",
            listOf("A piano", "A backpack", "A compass", "A door"), 0,
            "You tap its black and white keys!"
        ),
        QuizQuestion(
            "l4", QuizCategory.LOGIC, QuizDifficulty.MEDIUM,
            "If you face North and turn 90° right twice, which way do you face?",
            listOf("South", "East", "West", "North"), 0,
            "Two right turns make a half-circle (180°)."
        ),
        QuizQuestion(
            "l5", QuizCategory.LOGIC, QuizDifficulty.MEDIUM,
            "Which one does NOT belong in this group?",
            listOf("Car", "Oak Tree", "Pine Tree", "Cherry Tree"), 0,
            "Three are living plants."
        ),
        QuizQuestion(
            "l6", QuizCategory.LOGIC, QuizDifficulty.GENIUS,
            "A bat and ball cost 110 coins. The bat costs 100 more than the ball. Ball price?",
            listOf("5 coins", "10 coins", "15 coins", "20 coins"), 0,
            "If the ball is 5, the bat is 105 → total 110!"
        ),
        QuizQuestion(
            "l7", QuizCategory.LOGIC, QuizDifficulty.GENIUS,
            "I speak without a mouth and hear without ears in caves. What am I?",
            listOf("An echo", "A cloud", "A river", "A lantern"), 0,
            "Sound bounces back off stone walls."
        ),
        QuizQuestion(
            "l8", QuizCategory.LOGIC, QuizDifficulty.EASY,
            "What comes next: Sun, Moon, Sun, Moon, ?",
            listOf("Sun", "Star", "Cloud", "Rain"), 0,
            "It alternates back and forth every step."
        ),

        // --- SCIENCE & SPACE ---
        QuizQuestion(
            "s1", QuizCategory.SCIENCE, QuizDifficulty.EASY,
            "Which planet is famous as the Red Planet?",
            listOf("Mars", "Venus", "Earth", "Jupiter"), 0,
            "Its dusty soil is rich in iron oxide (rust)."
        ),
        QuizQuestion(
            "s2", QuizCategory.SCIENCE, QuizDifficulty.EASY,
            "What gas do green trees release that helps us breathe?",
            listOf("Oxygen", "Helium", "Smoke", "Sand"), 0,
            "Trees make this using sunlight and water!"
        ),
        QuizQuestion(
            "s3", QuizCategory.SCIENCE, QuizDifficulty.MEDIUM,
            "What force pulls jumping players back down to the ground?",
            listOf("Gravity", "Friction", "Magnetism", "Wind"), 0,
            "Earth keeps everything anchored with this pull."
        ),
        QuizQuestion(
            "s4", QuizCategory.SCIENCE, QuizDifficulty.MEDIUM,
            "Water freezes into solid ice at what Celsius temperature?",
            listOf("0°C", "10°C", "50°C", "100°C"), 0,
            "Boiling is 100°C; freezing is at zero!"
        ),
        QuizQuestion(
            "s5", QuizCategory.SCIENCE, QuizDifficulty.MEDIUM,
            "Which part of a plant drinks up water from the soil?",
            listOf("Roots", "Petals", "Leaves", "Seeds"), 0,
            "This part stays underground holding the plant steady."
        ),
        QuizQuestion(
            "s6", QuizCategory.SCIENCE, QuizDifficulty.GENIUS,
            "Which is the largest planet in our Solar System?",
            listOf("Jupiter", "Saturn", "Neptune", "Earth"), 0,
            "It's a giant gas world with the Great Red Spot."
        ),
        QuizQuestion(
            "s7", QuizCategory.SCIENCE, QuizDifficulty.EASY,
            "How many legs does a spider have?",
            listOf("8", "6", "4", "10"), 0,
            "Insects have 6; spiders have 2 more."
        ),
        QuizQuestion(
            "s8", QuizCategory.SCIENCE, QuizDifficulty.GENIUS,
            "Roughly how long does sunlight take to reach Earth?",
            listOf("8 minutes", "8 seconds", "8 hours", "1 day"), 0,
            "Less than ten minutes at light speed!"
        ),
        QuizQuestion(
            "s9", QuizCategory.SCIENCE, QuizDifficulty.MEDIUM,
            "Which cloud type usually brings heavy rain and lightning?",
            listOf("Cumulonimbus", "Cotton puff", "Fog mist", "Cirrus"), 0,
            "Tall dark storm clouds start with 'Cumulo-'."
        ),

        // --- WORLD EXPLORER ---
        QuizQuestion(
            "w1", QuizCategory.WORLD, QuizDifficulty.EASY,
            "Which ocean is the largest on Earth?",
            listOf("Pacific Ocean", "Atlantic Ocean", "Indian Ocean", "Arctic Ocean"), 0,
            "It stretches between Asia, Australia, and the Americas."
        ),
        QuizQuestion(
            "w2", QuizCategory.WORLD, QuizDifficulty.EASY,
            "How many continents are there on Earth?",
            listOf("7", "5", "6", "9"), 0,
            "Asia, Africa, North & South America, Antarctica, Europe, Australia."
        ),
        QuizQuestion(
            "w3", QuizCategory.WORLD, QuizDifficulty.MEDIUM,
            "Which country is home to the Taj Mahal?",
            listOf("India", "Egypt", "Japan", "France"), 0,
            "It sits in the city of Agra."
        ),
        QuizQuestion(
            "w4", QuizCategory.WORLD, QuizDifficulty.MEDIUM,
            "Which instrument always points toward magnetic North?",
            listOf("Compass", "Clock", "Ruler", "Telescope"), 0,
            "Explorers check this needle on every map!"
        ),
        QuizQuestion(
            "w5", QuizCategory.WORLD, QuizDifficulty.EASY,
            "What is the tallest land animal in the world?",
            listOf("Giraffe", "Elephant", "Lion", "Zebra"), 0,
            "Its long neck reaches high tree leaves."
        ),
        QuizQuestion(
            "w6", QuizCategory.WORLD, QuizDifficulty.MEDIUM,
            "Which desert is the largest hot desert on Earth?",
            listOf("Sahara", "Gobi", "Mojave", "Thar"), 0,
            "Located across northern Africa."
        ),
        QuizQuestion(
            "w7", QuizCategory.WORLD, QuizDifficulty.GENIUS,
            "Which mountain range contains Mount Everest?",
            listOf("Himalayas", "Andes", "Alps", "Rockies"), 0,
            "The highest peaks in Asia."
        ),
        QuizQuestion(
            "w8", QuizCategory.WORLD, QuizDifficulty.EASY,
            "Which direction does the Sun rise from?",
            listOf("East", "West", "North", "South"), 0,
            "Morning light starts in the E!"
        ),

        // --- VSMART GAME SKILL LAB ---
        QuizQuestion(
            "g1", QuizCategory.GAME_SKILL, QuizDifficulty.EASY,
            "In Vsmart World, which tool mines Stone & Ore fastest?",
            listOf("Pickaxe", "Axe", "Shovel", "Fishing Rod"), 0,
            "Always match rocky blocks with the pointed mining tool!"
        ),
        QuizQuestion(
            "g2", QuizCategory.GAME_SKILL, QuizDifficulty.EASY,
            "Which ammo powers every Blaster & Star Cannon?",
            listOf("Energy Cells", "Wood Logs", "Wheat", "Sand"), 0,
            "Check the glowing number next to your Blaster chip."
        ),
        QuizQuestion(
            "g3", QuizCategory.GAME_SKILL, QuizDifficulty.EASY,
            "Which item quickly restores +40 Health and +20 Shield?",
            listOf("Berry Juice", "Coal", "Flint", "Brick"), 0,
            "Craft this tasty drink in the Workshop!"
        ),
        QuizQuestion(
            "g4", QuizCategory.GAME_SKILL, QuizDifficulty.MEDIUM,
            "What does sleeping on a Bed block in Play Mode do?",
            listOf("Sets Day & heals 100%", "Deletes blocks", "Changes coins", "Spawns rain"), 0,
            "Great tactic after fighting Slime Bots at night!"
        ),
        QuizQuestion(
            "g5", QuizCategory.GAME_SKILL, QuizDifficulty.MEDIUM,
            "Which vehicle is fastest when crossing wide blue water lakes?",
            listOf("Boat", "Turbo Kart", "Walking", "Crouching"), 0,
            "It floats right on top of waves!"
        ),
        QuizQuestion(
            "g6", QuizCategory.GAME_SKILL, QuizDifficulty.MEDIUM,
            "To build a huge castle FAST in Build Mode, what should you use?",
            listOf("Quick Stamps", "Single tap", "Zoom out", "Emotes"), 0,
            "Tap the magic wand button next to the hotbar."
        ),
        QuizQuestion(
            "g7", QuizCategory.GAME_SKILL, QuizDifficulty.GENIUS,
            "Which enemy drops Crystal Shards & Steel Plates when defeated?",
            listOf("Crystal Golem", "Chicken", "Sheep", "Cloud"), 0,
            "The big purple armored guardian in Arena Waves!"
        ),
        QuizQuestion(
            "g8", QuizCategory.GAME_SKILL, QuizDifficulty.MEDIUM,
            "How do you zoom in accurately before firing a Blaster?",
            listOf("Scope Zoom button", "Jump twice", "Open Map", "Rotate block"), 0,
            "Look for the glowing cyan crosshair toggle!"
        ),
        QuizQuestion(
            "g9", QuizCategory.GAME_SKILL, QuizDifficulty.EASY,
            "What happens to every block you build anywhere in the unlimited world?",
            listOf("Auto-saved safely", "Lost on walk", "Turns to sand", "Disappears"), 0,
            "Your builds save automatically into local storage!"
        ),
        QuizQuestion(
            "g10", QuizCategory.GAME_SKILL, QuizDifficulty.GENIUS,
            "Best strategy to survive a high-wave Slime Bot attack?",
            listOf("Keep moving & use Shield", "Stand still", "Break the floor", "Walk into corner"), 0,
            "Moving lets your Energy Shield recharge between blasts!"
        )
    )
}
