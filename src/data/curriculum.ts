import type { TestCase } from "../engine/challengeRunner";

export interface CodeLineWalkthrough {
  line: string;
  explanation: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PracticeChallenge {
  title: string;
  goal: string;
  instructions: string[];
  hint: string;
  starterCode: string;
  solutionCode: string;
  requiredKeywords?: string[];
  testCases: TestCase[];
}

export interface Lesson {
  id: string;
  chapterId: string;
  number: string;
  title: string;
  level: "Absolute Beginner" | "Beginner" | "Intermediate" | "Advanced";
  durationMinutes: number;
  xpReward: number;
  summary: string;
  realLifeAnalogy: string;
  simpleExplanation: string[];
  exampleCode: string;
  codeWalkthrough: CodeLineWalkthrough[];
  challenge: PracticeChallenge;
  quizzes: QuizQuestion[];
}

export interface MiniProject {
  id: string;
  chapterId: string;
  title: string;
  subtitle: string;
  xpReward: number;
  realWorldScenario: string;
  steps: string[];
  starterCode: string;
  solutionCode: string;
  testCases: TestCase[];
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  level: "Absolute Beginner" | "Beginner" | "Intermediate" | "Advanced";
  description: string;
  lessons: Lesson[];
  project: MiniProject;
}

export const CURRICULUM: Chapter[] = [
  {
    id: "ch-1",
    number: 1,
    title: "First Steps in Python",
    level: "Absolute Beginner",
    description: "Start from zero. Learn how to talk to the computer, store information, do math, and ask questions.",
    lessons: [
      {
        id: "ch1-l1",
        chapterId: "ch-1",
        number: "1.1",
        title: "Say Hello with print()",
        level: "Absolute Beginner",
        durationMinutes: 4,
        xpReward: 50,
        summary: "Write your very first line of Python code and make words appear on the screen.",
        realLifeAnalogy:
          "Think of print() like a megaphone. Anything you put inside the brackets gets spoken out loud on your screen.",
        simpleExplanation: [
          "Coding means giving clear instructions to a computer, one step at a time.",
          "In Python, the word print() tells the computer: 'Show this on the screen.'",
          "When you want to show words (called text or a string), wrap them inside quotes like \"Hello\".",
        ],
        exampleCode: `# My first Python program
print("Hello, world!")
print("I am learning Python today.")`,
        codeWalkthrough: [
          {
            line: "# My first Python program",
            explanation:
              "Lines starting with # are notes for humans. Python skips them when running your code.",
          },
          {
            line: 'print("Hello, world!")',
            explanation:
              "print() displays text on the screen. The quotes tell Python that Hello, world! is plain text.",
          },
          {
            line: 'print("I am learning Python today.")',
            explanation:
              "Python runs from top to bottom. So this second message appears on a new line right below the first.",
          },
        ],
        challenge: {
          title: "Print Two Friendly Lines",
          goal: "Use print() twice to greet the user and share your favorite food.",
          instructions: [
            "On line 1, print exactly: Welcome to Python!",
            "On line 2, print: Pizza is great!",
          ],
          hint: 'Write two print() lines. Put quotes around the words inside the parentheses, like print("Welcome to Python!").',
          starterCode: `# Write your two print statements below
print("Welcome to Python!")
`,
          solutionCode: `print("Welcome to Python!")
print("Pizza is great!")`,
          requiredKeywords: ["print"],
          testCases: [
            {
              id: "hello-two-lines",
              label: "Prints both lines accurately",
              expectedOutput: "Welcome to Python!\nPizza is great!",
            },
          ],
        },
        quizzes: [
          {
            id: "ch1-l1-q1",
            question: "What does print() do in Python?",
            options: [
              "Sends a page to a paper printer",
              "Shows text or numbers on your screen",
              "Deletes your code after running",
              "Saves a file to your desktop",
            ],
            correctIndex: 1,
            explanation: "print() displays whatever you put inside the parentheses on the screen console.",
          },
          {
            id: "ch1-l1-q2",
            question: "Why do we put quotes around \"Hello\" inside print(\"Hello\")?",
            options: [
              "To make the text look fancy",
              "To tell Python this is plain text, not a command",
              "Because Python only accepts uppercase letters",
              "To make the computer run faster",
            ],
            correctIndex: 1,
            explanation: "Quotes tell Python that the words inside are text data (a string), not a Python command.",
          },
        ],
      },
      {
        id: "ch1-l2",
        chapterId: "ch-1",
        number: "1.2",
        title: "Variables: Labeled Boxes",
        level: "Absolute Beginner",
        durationMinutes: 5,
        xpReward: 50,
        summary: "Save names, numbers, and facts inside named variables so you can reuse them anytime.",
        realLifeAnalogy:
          "Imagine moving to a new house. You put your shoes in a box and write 'shoes' on the side. In Python, that box is a variable.",
        simpleExplanation: [
          "A variable stores a value so your program remembers it later.",
          "The equals sign (=) means 'put the value on the right inside the box on the left.'",
          "You can change what is inside a variable anytime by assigning a new value to it.",
        ],
        exampleCode: `name = "Maya"
age = 24
print(name)
print(age)`,
        codeWalkthrough: [
          {
            line: 'name = "Maya"',
            explanation: 'Creates a box named name and puts the text "Maya" inside it.',
          },
          {
            line: "age = 24",
            explanation: "Creates a box named age and puts the whole number 24 inside it. Numbers do not need quotes.",
          },
          {
            line: "print(name)",
            explanation: "Looks inside the name box and prints Maya. Notice there are no quotes around name here!",
          },
          {
            line: "print(age)",
            explanation: "Looks inside the age box and prints 24.",
          },
        ],
        challenge: {
          title: "Store and Print Your City",
          goal: "Create two variables called city and temperature, then print both.",
          instructions: [
            'Create a variable named city with the value "Tokyo"',
            "Create a variable named temperature with the number 22",
            "Print city on the first line, then temperature on the second line",
          ],
          hint: 'Write city = "Tokyo" on line 1 and temperature = 22 on line 2. Then print(city) and print(temperature).',
          starterCode: `city = ""
temperature = 0

print(city)
print(temperature)`,
          solutionCode: `city = "Tokyo"
temperature = 22

print(city)
print(temperature)`,
          testCases: [
            {
              id: "var-city-temp",
              label: "Stores city='Tokyo', temperature=22 and prints them",
              expectedOutput: "Tokyo\n22",
              expectedVars: { city: "Tokyo", temperature: 22 },
            },
          ],
        },
        quizzes: [
          {
            id: "ch1-l2-q1",
            question: "What will print(score) show if score = 10?",
            options: ["score", "10", "\"score\"", "Nothing"],
            correctIndex: 1,
            explanation: "Without quotes, Python checks inside the variable box called score and prints 10.",
          },
          {
            id: "ch1-l2-q2",
            question: "Which variable name is valid in Python?",
            options: ["2nd_player", "my-name", "user_age", "first name"],
            correctIndex: 2,
            explanation: "Variable names can use letters, numbers, and underscores (_), and cannot start with a number or contain spaces.",
          },
        ],
      },
      {
        id: "ch1-l3",
        chapterId: "ch-1",
        number: "1.3",
        title: "Numbers & Everyday Math",
        level: "Absolute Beginner",
        durationMinutes: 5,
        xpReward: 50,
        summary: "Add, subtract, multiply, divide, and use whole numbers (int) and decimals (float).",
        realLifeAnalogy:
          "Python works just like the calculator on your phone, except it can remember every answer in variables.",
        simpleExplanation: [
          "Whole numbers like 5 or -3 are called integers (int). Numbers with a decimal point like 4.99 are called floats.",
          "Use + to add, - to subtract, * to multiply, and / to divide.",
          "Use ** for powers (like 3 ** 2 equals 9) and % to get the remainder after dividing.",
        ],
        exampleCode: `apples = 4
price_each = 1.5
total = apples * price_each
print(total)`,
        codeWalkthrough: [
          {
            line: "apples = 4",
            explanation: "Stores the whole number 4 in a variable named apples.",
          },
          {
            line: "price_each = 1.5",
            explanation: "Stores the decimal number 1.5 in price_each.",
          },
          {
            line: "total = apples * price_each",
            explanation: "Multiplies 4 by 1.5 (which is 6.0) and saves the result in total.",
          },
          {
            line: "print(total)",
            explanation: "Shows 6.0 on the screen.",
          },
        ],
        challenge: {
          title: "Coffee Shop Total",
          goal: "Calculate the total price for 3 coffees at $4 each plus a $2 tip.",
          instructions: [
            "Create a variable cups = 3",
            "Create a variable price = 4",
            "Create a variable tip = 2",
            "Calculate total = cups * price + tip and print(total)",
          ],
          hint: "Multiply cups * price first, then add tip. Print total at the end.",
          starterCode: `cups = 3
price = 4
tip = 2
# Calculate total below
total = 0
print(total)`,
          solutionCode: `cups = 3
price = 4
tip = 2
total = cups * price + tip
print(total)`,
          testCases: [
            {
              id: "coffee-math",
              label: "Computes 3 * 4 + 2 = 14",
              expectedOutput: "14",
              expectedVars: { total: 14 },
            },
          ],
        },
        quizzes: [
          {
            id: "ch1-l3-q1",
            question: "Which symbol multiplies two numbers in Python?",
            options: ["x", "*", "#", "^"],
            correctIndex: 1,
            explanation: "Python uses the asterisk (*) for multiplication, like 3 * 4.",
          },
          {
            id: "ch1-l3-q2",
            question: "What is 10 % 3 in Python?",
            options: ["3", "3.33", "1", "30"],
            correctIndex: 2,
            explanation: "10 divided by 3 is 3 with 1 left over. The % operator gives that remainder: 1.",
          },
        ],
      },
      {
        id: "ch1-l4",
        chapterId: "ch-1",
        number: "1.4",
        title: "f-Strings & User Input",
        level: "Absolute Beginner",
        durationMinutes: 6,
        xpReward: 60,
        summary: "Mix variables cleanly inside sentences with f-strings and ask the user questions with input().",
        realLifeAnalogy:
          "An f-string is like a fill-in-the-blank greeting card: 'Happy Birthday, ___!' where Python fills in the blank automatically.",
        simpleExplanation: [
          "Put the letter f right before quotes like f\"Hi {name}!\" to insert any variable inside curly braces { }.",
          "input(\"Your name: \") pauses your program, waits for the user to type something, and returns what they typed as text.",
          "To do math with input(), wrap it in int() or float() to turn text into a number.",
        ],
        exampleCode: `name = input("What is your name? ")
age = int(input("How old are you? "))
print(f"Nice to meet you, {name}!")
print(f"Next year you will be {age + 1}.")`,
        codeWalkthrough: [
          {
            line: 'name = input("What is your name? ")',
            explanation: "Asks the user a question and saves their typed answer in name.",
          },
          {
            line: 'age = int(input("How old are you? "))',
            explanation: "Gets the user's answer and converts it from text into a whole number using int().",
          },
          {
            line: 'print(f"Nice to meet you, {name}!")',
            explanation: "The f before the quote lets Python replace {name} with whatever name the user typed.",
          },
          {
            line: 'print(f"Next year you will be {age + 1}.")',
            explanation: "You can even put math like age + 1 right inside the curly braces!",
          },
        ],
        challenge: {
          title: "Personal Greeting",
          goal: "Ask for a user's name and print a friendly greeting using an f-string.",
          instructions: [
            "Read the user's name using input()",
            'Print: Hello, <name>! Welcome!',
          ],
          hint: 'Save name = input("Name: "), then write print(f"Hello, {name}! Welcome!").',
          starterCode: `name = input("Enter your name: ")
# Print the greeting using an f-string
`,
          solutionCode: `name = input("Enter your name: ")
print(f"Hello, {name}! Welcome!")`,
          requiredKeywords: ["input", "print"],
          testCases: [
            {
              id: "greet-sam",
              label: "Greets Sam properly",
              inputs: ["Sam"],
              expectedIncludes: ["Hello, Sam! Welcome!"],
            },
            {
              id: "greet-lin",
              label: "Greets Lin properly",
              inputs: ["Lin"],
              expectedIncludes: ["Hello, Lin! Welcome!"],
            },
          ],
        },
        quizzes: [
          {
            id: "ch1-l4-q1",
            question: "What type of value does input() always give you?",
            options: ["A whole number (int)", "Text (str)", "True or False (bool)", "A list"],
            correctIndex: 1,
            explanation: "input() always gives back text (a string). Use int() or float() if you want to do math with it.",
          },
          {
            id: "ch1-l4-q2",
            question: "How do you write an f-string in Python?",
            options: [
              'print("Hello {name}")',
              'print(f"Hello {name}")',
              'print("Hello [name]")',
              'print(f"Hello (name)")',
            ],
            correctIndex: 1,
            explanation: 'Put f right before the opening quote and wrap variable names inside {curly braces}.',
          },
        ],
      },
    ],
    project: {
      id: "proj-1",
      chapterId: "ch-1",
      title: "Smart Restaurant Tip Calculator",
      subtitle: "Build a real tool that splits a dinner bill and adds a tip.",
      xpReward: 120,
      realWorldScenario:
        "You and your friends just finished dinner. Instead of doing mental math, build a clean Python calculator that asks for the bill amount, tip percentage, and number of people, then prints each person's share.",
      steps: [
        "Ask for the bill amount with float(input(...)).",
        "Ask for the tip percentage (like 15) with float(input(...)).",
        "Ask how many people are splitting the bill with int(input(...)).",
        "Calculate the total with tip, divide by people, and print the result formatted to 2 decimal places using :.2f.",
      ],
      starterCode: `bill = float(input("Bill amount: "))
tip_percent = float(input("Tip %: "))
people = int(input("Number of people: "))

# 1. Calculate tip_amount and total
tip_amount = bill * (tip_percent / 100)
total = bill + tip_amount

# 2. Calculate each person's share
per_person = 0

# 3. Print formatted result
print(f"Each person pays: \${per_person:.2f}")`,
      solutionCode: `bill = float(input("Bill amount: "))
tip_percent = float(input("Tip %: "))
people = int(input("Number of people: "))

tip_amount = bill * (tip_percent / 100)
total = bill + tip_amount
per_person = total / people

print(f"Each person pays: \${per_person:.2f}")`,
      testCases: [
        {
          id: "tip-100-15-2",
          label: "$100 bill + 15% tip split by 2 = $57.50",
          inputs: ["100", "15", "2"],
          expectedIncludes: ["Each person pays: $57.50"],
        },
        {
          id: "tip-80-20-4",
          label: "$80 bill + 20% tip split by 4 = $24.00",
          inputs: ["80", "20", "4"],
          expectedIncludes: ["Each person pays: $24.00"],
        },
      ],
    },
  },
  {
    id: "ch-2",
    number: 2,
    title: "Making Decisions & Loops",
    level: "Beginner",
    description: "Teach your code to make smart choices with if/else and repeat work automatically using loops.",
    lessons: [
      {
        id: "ch2-l1",
        chapterId: "ch-2",
        number: "2.1",
        title: "True, False & Comparisons",
        level: "Beginner",
        durationMinutes: 5,
        xpReward: 60,
        summary: "Ask yes-or-no questions in code using booleans and comparison operators.",
        realLifeAnalogy:
          "Before crossing a street, you check: 'Is the light green?' The answer is either True (yes) or False (no).",
        simpleExplanation: [
          "A boolean is a value that is either True or False (always capital T and F).",
          "Use == to check if two things are equal. (Remember: one = stores a value, two == compares values!)",
          "You can also use != (not equal), > (greater than), < (less than), >=, and <=.",
        ],
        exampleCode: `age = 20
is_adult = age >= 18
print(is_adult)
print(5 == 5)
print(10 < 3)`,
        codeWalkthrough: [
          {
            line: "age = 20",
            explanation: "Stores the number 20 inside age.",
          },
          {
            line: "is_adult = age >= 18",
            explanation: "Checks if 20 is greater than or equal to 18. That is true, so is_adult becomes True.",
          },
          {
            line: "print(is_adult)",
            explanation: "Prints True.",
          },
          {
            line: "print(5 == 5)",
            explanation: "Checks if 5 equals 5 and prints True.",
          },
          {
            line: "print(10 < 3)",
            explanation: "Checks if 10 is smaller than 3. It is not, so it prints False.",
          },
        ],
        challenge: {
          title: "Check Free Shipping",
          goal: "Check whether a cart total qualifies for free shipping ($50 or more).",
          instructions: [
            "Read cart_total as an integer using int(input())",
            "Store cart_total >= 50 inside free_shipping",
            "Print free_shipping",
          ],
          hint: "Use free_shipping = cart_total >= 50 and then print(free_shipping).",
          starterCode: `cart_total = int(input("Cart total: "))
free_shipping = False
print(free_shipping)`,
          solutionCode: `cart_total = int(input("Cart total: "))
free_shipping = cart_total >= 50
print(free_shipping)`,
          testCases: [
            {
              id: "ship-60",
              label: "Cart $60 -> True",
              inputs: ["60"],
              expectedIncludes: ["True"],
            },
            {
              id: "ship-35",
              label: "Cart $35 -> False",
              inputs: ["35"],
              expectedIncludes: ["False"],
            },
          ],
        },
        quizzes: [
          {
            id: "ch2-l1-q1",
            question: "What is the difference between = and == in Python?",
            options: [
              "There is no difference",
              "= stores a value, == checks if two values are equal",
              "== is only for numbers, = is for text",
              "= is faster than ==",
            ],
            correctIndex: 1,
            explanation: "Single = puts a value into a variable. Double == asks a yes/no question: are these two things equal?",
          },
          {
            id: "ch2-l1-q2",
            question: "What does 7 != 5 evaluate to?",
            options: ["True", "False", "7", "Error"],
            correctIndex: 0,
            explanation: "!= means 'not equal to'. Since 7 is not equal to 5, the answer is True.",
          },
        ],
      },
      {
        id: "ch2-l2",
        chapterId: "ch-2",
        number: "2.2",
        title: "if, elif, and else",
        level: "Beginner",
        durationMinutes: 6,
        xpReward: 70,
        summary: "Run different blocks of code depending on whether a condition is true or false.",
        realLifeAnalogy:
          "Think of a morning routine: IF it is raining, grab an umbrella. ELSE IF it is cold, wear a jacket. ELSE, wear a t-shirt.",
        simpleExplanation: [
          "An if statement checks a condition. If it is True, Python runs the indented lines underneath.",
          "Indentation (4 spaces at the start of a line) is how Python knows which lines belong inside the if block.",
          "Use elif ('else if') for extra checks, and else as a backup when nothing above matched.",
        ],
        exampleCode: `temp = 28
if temp >= 30:
    print("It is hot!")
elif temp >= 18:
    print("Nice weather.")
else:
    print("Bring a sweater.")`,
        codeWalkthrough: [
          {
            line: "temp = 28",
            explanation: "Sets the current temperature to 28.",
          },
          {
            line: "if temp >= 30:",
            explanation: "Checks if 28 is at least 30. That is False, so Python skips the next line.",
          },
          {
            line: "elif temp >= 18:",
            explanation: "Checks the backup condition: is 28 at least 18? Yes! This is True.",
          },
          {
            line: '    print("Nice weather.")',
            explanation: "Indented 4 spaces, so it runs only because elif was True. Then Python skips the else block.",
          },
        ],
        challenge: {
          title: "Movie Ticket Price",
          goal: "Print the ticket price based on a visitor's age.",
          instructions: [
            "Read age with int(input())",
            'If age < 12, print "Child: $8"',
            'Elif age >= 65, print "Senior: $10"',
            'Else, print "Adult: $14"',
          ],
          hint: "Remember to put a colon : at the end of if, elif, and else, and indent each print line by 4 spaces.",
          starterCode: `age = int(input("Age: "))
# Write your if / elif / else below
`,
          solutionCode: `age = int(input("Age: "))
if age < 12:
    print("Child: $8")
elif age >= 65:
    print("Senior: $10")
else:
    print("Adult: $14")`,
          requiredKeywords: ["if", "else"],
          testCases: [
            { id: "age-8", label: "Age 8 -> Child: $8", inputs: ["8"], expectedIncludes: ["Child: $8"] },
            { id: "age-70", label: "Age 70 -> Senior: $10", inputs: ["70"], expectedIncludes: ["Senior: $10"] },
            { id: "age-25", label: "Age 25 -> Adult: $14", inputs: ["25"], expectedIncludes: ["Adult: $14"] },
          ],
        },
        quizzes: [
          {
            id: "ch2-l2-q1",
            question: "How does Python know which lines belong inside an if block?",
            options: [
              "Curly brackets { }",
              "Indentation (spaces at the start of the line)",
              "The word END",
              "Semicolons ;",
            ],
            correctIndex: 1,
            explanation: "Python uses indentation (usually 4 spaces) to group lines inside if, loops, and functions.",
          },
          {
            id: "ch2-l2-q2",
            question: "When does the else block run?",
            options: [
              "Always after the if block",
              "Only when the if and all elif conditions are False",
              "Before the if block",
              "Every other time the program runs",
            ],
            correctIndex: 1,
            explanation: "else is the fallback plan that runs only if none of the conditions above it were True.",
          },
        ],
      },
      {
        id: "ch2-l3",
        chapterId: "ch-2",
        number: "2.3",
        title: "for Loops & range()",
        level: "Beginner",
        durationMinutes: 6,
        xpReward: 70,
        summary: "Repeat an action a set number of times without copying and pasting code.",
        realLifeAnalogy:
          "Instead of writing 'wash 1 plate' five times on your chore list, you just write: 'For each of the 5 plates, wash it.'",
        simpleExplanation: [
          "A for loop repeats indented code once for every item in a sequence.",
          "range(5) creates a sequence of 5 numbers starting from 0: 0, 1, 2, 3, 4.",
          "range(1, 6) starts at 1 and stops right before 6, giving you 1, 2, 3, 4, 5.",
        ],
        exampleCode: `for num in range(1, 4):
    print(f"Step {num}")`,
        codeWalkthrough: [
          {
            line: "for num in range(1, 4):",
            explanation: "Creates numbers 1, 2, 3. Each time the loop runs, num holds the next number.",
          },
          {
            line: '    print(f"Step {num}")',
            explanation: "Prints Step 1, then Step 2, then Step 3.",
          },
        ],
        challenge: {
          title: "Countdown Rocket Launch",
          goal: "Print numbers from 1 to 5, then print Blast off! at the end.",
          instructions: [
            "Use a for loop with range(1, 6)",
            "Print each number inside the loop",
            'After the loop finishes (not indented), print "Blast off!"',
          ],
          hint: 'Write for i in range(1, 6): and indent print(i). Put print("Blast off!") unindented below the loop.',
          starterCode: `# Print 1 through 5, then Blast off!
`,
          solutionCode: `for i in range(1, 6):
    print(i)
print("Blast off!")`,
          requiredKeywords: ["for", "range"],
          testCases: [
            {
              id: "rocket-1-5",
              label: "Prints 1 to 5 followed by Blast off!",
              expectedOutput: "1\n2\n3\n4\n5\nBlast off!",
            },
          ],
        },
        quizzes: [
          {
            id: "ch2-l3-q1",
            question: "What numbers does range(4) generate?",
            options: ["1, 2, 3, 4", "0, 1, 2, 3", "0, 1, 2, 3, 4", "1, 2, 3"],
            correctIndex: 1,
            explanation: "range(4) starts at 0 and stops right before 4, giving 0, 1, 2, 3.",
          },
          {
            id: "ch2-l3-q2",
            question: "How many times will a loop with range(2, 5) run?",
            options: ["2 times", "3 times", "4 times", "5 times"],
            correctIndex: 1,
            explanation: "range(2, 5) gives 2, 3, 4 — that is 3 numbers, so the loop runs 3 times.",
          },
        ],
      },
      {
        id: "ch2-l4",
        chapterId: "ch-2",
        number: "2.4",
        title: "while Loops & break",
        level: "Beginner",
        durationMinutes: 6,
        xpReward: 70,
        summary: "Keep repeating an action while a condition stays True, or stop early with break.",
        realLifeAnalogy:
          "A while loop is like filling a water glass: 'While the glass is not full, keep pouring.' Once it is full, you stop.",
        simpleExplanation: [
          "A while loop checks a condition before every turn. As long as it is True, the loop keeps going.",
          "Always make sure something inside the loop changes the condition, or it will loop forever!",
          "Use the word break to jump out of a loop right away when a goal is reached.",
        ],
        exampleCode: `coins = 1
while coins <= 3:
    print(f"Coin #{coins}")
    coins += 1`,
        codeWalkthrough: [
          {
            line: "coins = 1",
            explanation: "Starts our counter at 1.",
          },
          {
            line: "while coins <= 3:",
            explanation: "Keeps looping as long as coins is 3 or less.",
          },
          {
            line: '    print(f"Coin #{coins}")',
            explanation: "Prints the current coin number.",
          },
          {
            line: "    coins += 1",
            explanation: "Adds 1 to coins (same as coins = coins + 1) so the loop eventually stops.",
          },
        ],
        challenge: {
          title: "Sum Until Limit",
          goal: "Use a while loop to double a number starting at 1 until it exceeds 20, printing each step.",
          instructions: [
            "Start with num = 1",
            "While num <= 20: print(num), then multiply num by 2 (num *= 2)",
          ],
          hint: "Each turn inside while num <= 20:, run print(num) and then num *= 2.",
          starterCode: `num = 1
while num <= 20:
    # Print num and double it
    `,
          solutionCode: `num = 1
while num <= 20:
    print(num)
    num *= 2`,
          requiredKeywords: ["while"],
          testCases: [
            {
              id: "double-20",
              label: "Prints 1, 2, 4, 8, 16",
              expectedOutput: "1\n2\n4\n8\n16",
            },
          ],
        },
        quizzes: [
          {
            id: "ch2-l4-q1",
            question: "What does break do inside a loop?",
            options: [
              "Skips to the next turn only",
              "Stops and exits the loop immediately",
              "Pauses for 1 second",
              "Restarts the loop from zero",
            ],
            correctIndex: 1,
            explanation: "break immediately stops the loop and moves to the code after the loop.",
          },
          {
            id: "ch2-l4-q2",
            question: "What happens if a while loop condition never becomes False?",
            options: [
              "Python skips the loop",
              "It runs once and stops",
              "It creates an infinite loop that keeps repeating",
              "It prints True automatically",
            ],
            correctIndex: 2,
            explanation: "If the condition stays True forever (and there is no break), the loop never ends.",
          },
        ],
      },
    ],
    project: {
      id: "proj-2",
      chapterId: "ch-2",
      title: "Secret Number Guessing Game",
      subtitle: "Give the player hints ('Too high' or 'Too low') until they guess the secret number.",
      xpReward: 140,
      realWorldScenario:
        "Let's build a classic interactive game! The computer hides a secret number (say 7), and the player keeps guessing inside a while loop until they find it.",
      steps: [
        "Set secret = 7 and attempts = 0.",
        "Start a while True loop so the player can keep guessing.",
        "Read guess = int(input('Guess: ')) and add 1 to attempts.",
        "If guess == secret, print a win message with attempts and break. Otherwise say 'Too low' or 'Too high'.",
      ],
      starterCode: `secret = 7
attempts = 0

while True:
    guess = int(input("Guess the number: "))
    attempts += 1
    if guess == secret:
        print(f"Correct! You got it in {attempts} tries.")
        break
    elif guess < secret:
        print("Too low!")
    else:
        print("Too high!")`,
      solutionCode: `secret = 7
attempts = 0

while True:
    guess = int(input("Guess the number: "))
    attempts += 1
    if guess == secret:
        print(f"Correct! You got it in {attempts} tries.")
        break
    elif guess < secret:
        print("Too low!")
    else:
        print("Too high!")`,
      testCases: [
        {
          id: "guess-3-turns",
          label: "Handles low, high, and winning guess",
          inputs: ["3", "10", "7"],
          expectedIncludes: ["Too low!", "Too high!", "Correct! You got it in 3 tries."],
        },
      ],
    },
  },
  {
    id: "ch-3",
    number: 3,
    title: "Storing Collections",
    level: "Intermediate",
    description: "Work with real-world groups of data using Lists, Dictionaries, Tuples, and Sets.",
    lessons: [
      {
        id: "ch3-l1",
        chapterId: "ch-3",
        number: "3.1",
        title: "Lists: Ordered Collections",
        level: "Intermediate",
        durationMinutes: 6,
        xpReward: 70,
        summary: "Keep multiple items together in a single variable and add, remove, or read them by position.",
        realLifeAnalogy:
          "A list is just like a paper grocery list: items sit in order, and you can cross items off or add new ones to the bottom.",
        simpleExplanation: [
          "Create a list with square brackets: fruits = [\"apple\", \"banana\"].",
          "Python counts positions (called indexes) starting from 0! So fruits[0] is \"apple\".",
          "Use .append(item) to add something to the end, and len(fruits) to count how many items are inside.",
        ],
        exampleCode: `tasks = ["Email team", "Buy milk"]
tasks.append("Walk dog")
print(tasks[0])
print(len(tasks))`,
        codeWalkthrough: [
          {
            line: 'tasks = ["Email team", "Buy milk"]',
            explanation: "Creates a list with 2 text items inside square brackets.",
          },
          {
            line: 'tasks.append("Walk dog")',
            explanation: "Adds a third item to the end of the tasks list.",
          },
          {
            line: "print(tasks[0])",
            explanation: "Index 0 means the very first item, so it prints Email team.",
          },
          {
            line: "print(len(tasks))",
            explanation: "len() counts the items in the list and prints 3.",
          },
        ],
        challenge: {
          title: "Build a Playlist",
          goal: "Create a list of songs, add one more song, and print the total count and last song.",
          instructions: [
            'Start with songs = ["Sunrise", "Ocean"]',
            'Use .append("Midnight") to add a third song',
            "Print len(songs) on line 1, then print songs[-1] (the last item) on line 2",
          ],
          hint: 'Negative index -1 always grabs the last item in a list! Write songs.append("Midnight"), then print(len(songs)) and print(songs[-1]).',
          starterCode: `songs = ["Sunrise", "Ocean"]
# Add "Midnight" and print count + last song
`,
          solutionCode: `songs = ["Sunrise", "Ocean"]
songs.append("Midnight")
print(len(songs))
print(songs[-1])`,
          requiredKeywords: ["append", "len"],
          testCases: [
            {
              id: "playlist-check",
              label: "Appends Midnight, prints 3 and Midnight",
              expectedOutput: "3\nMidnight",
            },
          ],
        },
        quizzes: [
          {
            id: "ch3-l1-q1",
            question: "Given colors = [\"red\", \"green\", \"blue\"], what is colors[1]?",
            options: ['"red"', '"green"', '"blue"', "Error"],
            correctIndex: 1,
            explanation: 'Python starts counting at 0. Index 0 is "red", so index 1 is "green".',
          },
          {
            id: "ch3-l1-q2",
            question: "Which method adds a new item to the end of a list?",
            options: [".add()", ".push()", ".append()", ".insert_end()"],
            correctIndex: 2,
            explanation: "In Python, list.append(item) adds the item to the end of the list.",
          },
        ],
      },
      {
        id: "ch3-l2",
        chapterId: "ch-3",
        number: "3.2",
        title: "Looping & Slicing Lists",
        level: "Intermediate",
        durationMinutes: 6,
        xpReward: 70,
        summary: "Walk through every item in a list with a for loop and grab slices of a list easily.",
        realLifeAnalogy:
          "Slicing a list is like cutting the middle 3 slices out of a loaf of bread. Looping is checking every slice one by one.",
        simpleExplanation: [
          "You can loop straight over a list with: for item in my_list: — no range() needed!",
          "Slice a list with my_list[start:stop]. Remember, stop is not included.",
          "sum(numbers) adds up all numbers in a list in one quick command.",
        ],
        exampleCode: `prices = [10, 25, 15, 30]
top_two = prices[0:2]
print(top_two)
for p in prices:
    print(f"Item: \${p}")`,
        codeWalkthrough: [
          {
            line: "prices = [10, 25, 15, 30]",
            explanation: "Creates a list of 4 numbers.",
          },
          {
            line: "top_two = prices[0:2]",
            explanation: "Slices from index 0 up to (not including) index 2, giving [10, 25].",
          },
          {
            line: "for p in prices:",
            explanation: "Visits each price one by one and temporarily names it p.",
          },
          {
            line: '    print(f"Item: ${p}")',
            explanation: "Prints each price nicely formatted.",
          },
        ],
        challenge: {
          title: "Filter Big Scores",
          goal: "Loop through scores and print only the scores that are 80 or higher.",
          instructions: [
            "Given scores = [65, 88, 72, 95, 80]",
            "Loop through each s in scores",
            "If s >= 80, print(s)",
          ],
          hint: "Put an if s >= 80: inside your for s in scores: loop, and indent print(s) twice.",
          starterCode: `scores = [65, 88, 72, 95, 80]
for s in scores:
    # Print s if it is 80 or higher
    `,
          solutionCode: `scores = [65, 88, 72, 95, 80]
for s in scores:
    if s >= 80:
        print(s)`,
          requiredKeywords: ["for", "if"],
          testCases: [
            {
              id: "filter-scores",
              label: "Prints 88, 95, 80",
              expectedOutput: "88\n95\n80",
            },
          ],
        },
        quizzes: [
          {
            id: "ch3-l2-q1",
            question: "What does nums[1:3] return for nums = [10, 20, 30, 40]?",
            options: ["[10, 20, 30]", "[20, 30]", "[20, 30, 40]", "[10, 20]"],
            correctIndex: 1,
            explanation: "It starts at index 1 (20) and stops before index 3 (40), returning [20, 30].",
          },
          {
            id: "ch3-l2-q2",
            question: "What is the easiest way to add all numbers in a list called bills?",
            options: ["total(bills)", "sum(bills)", "count(bills)", "add(bills)"],
            correctIndex: 1,
            explanation: "Python's built-in sum() adds every number inside a list.",
          },
        ],
      },
      {
        id: "ch3-l3",
        chapterId: "ch-3",
        number: "3.3",
        title: "Dictionaries: Key-Value Pairs",
        level: "Intermediate",
        durationMinutes: 6,
        xpReward: 80,
        summary: "Look up values by a clear name (key) instead of memorizing index numbers.",
        realLifeAnalogy:
          "A dictionary is like your phone's contacts list: you look up a friend's name (the key) to instantly get their phone number (the value).",
        simpleExplanation: [
          "Dictionaries use curly braces { } with key: value pairs.",
          'Example: user = {"name": "Leo", "points": 120}.',
          'Read or change a value with user["name"], or safely look it up with user.get("name").',
        ],
        exampleCode: `menu = {"coffee": 4, "tea": 3}
menu["cake"] = 6
print(menu["coffee"])
for item, price in menu.items():
    print(f"{item}: \${price}")`,
        codeWalkthrough: [
          {
            line: 'menu = {"coffee": 4, "tea": 3}',
            explanation: 'Creates a dictionary mapping item names to prices.',
          },
          {
            line: 'menu["cake"] = 6',
            explanation: 'Adds a new entry "cake" with price 6.',
          },
          {
            line: 'print(menu["coffee"])',
            explanation: 'Looks up "coffee" and prints 4.',
          },
          {
            line: "for item, price in menu.items():",
            explanation: "Loops over both the key (item) and value (price) together.",
          },
        ],
        challenge: {
          title: "Inventory Lookup",
          goal: "Update stock in a dictionary and print the final apples count.",
          instructions: [
            'Given stock = {"apples": 5, "bananas": 8}',
            'Add "oranges": 10 to stock',
            'Increase stock["apples"] by 3',
            'Print stock["apples"] and stock["oranges"]',
          ],
          hint: 'Write stock["oranges"] = 10 and stock["apples"] += 3, then print both.',
          starterCode: `stock = {"apples": 5, "bananas": 8}
# Add oranges and update apples
`,
          solutionCode: `stock = {"apples": 5, "bananas": 8}
stock["oranges"] = 10
stock["apples"] += 3
print(stock["apples"])
print(stock["oranges"])`,
          testCases: [
            {
              id: "dict-stock",
              label: "Prints 8 for apples and 10 for oranges",
              expectedOutput: "8\n10",
            },
          ],
        },
        quizzes: [
          {
            id: "ch3-l3-q1",
            question: "Which brackets create a Python dictionary?",
            options: ["[ ]", "( )", "{ }", "< >"],
            correctIndex: 2,
            explanation: "Dictionaries use curly braces {key: value}.",
          },
          {
            id: "ch3-l3-q2",
            question: "Why is .get('email') safer than user['email']?",
            options: [
              "It returns None instead of crashing if the key is missing",
              "It automatically creates the key",
              "It converts numbers to text",
              "It deletes duplicates",
            ],
            correctIndex: 0,
            explanation: ".get() avoids a KeyError crash when a key does not exist yet.",
          },
        ],
      },
      {
        id: "ch3-l4",
        chapterId: "ch-3",
        number: "3.4",
        title: "Tuples & Sets",
        level: "Intermediate",
        durationMinutes: 5,
        xpReward: 70,
        summary: "Use tuples for fixed pairs that shouldn't change, and sets to remove duplicates automatically.",
        realLifeAnalogy:
          "A tuple is like a carved stone tablet (permanent order). A set is like a guest list where each person's name can only appear once.",
        simpleExplanation: [
          "A tuple uses parentheses: point = (10, 20). Once created, you cannot change its items.",
          "A set uses curly braces without colons: tags = {\"python\", \"web\"}. Sets automatically remove duplicates.",
          "Convert a list with duplicates into a unique set using set(my_list).",
        ],
        exampleCode: `coords = (40.7, -74.0)
names = ["Ana", "Bob", "Ana"]
unique_names = set(names)
print(coords[0])
print(len(unique_names))`,
        codeWalkthrough: [
          {
            line: "coords = (40.7, -74.0)",
            explanation: "Creates a tuple holding latitude and longitude that stays fixed.",
          },
          {
            line: 'names = ["Ana", "Bob", "Ana"]',
            explanation: "A list where Ana appears twice.",
          },
          {
            line: "unique_names = set(names)",
            explanation: 'Turns the list into a set so "Ana" only appears once.',
          },
          {
            line: "print(len(unique_names))",
            explanation: "Prints 2 because there are only 2 unique names.",
          },
        ],
        challenge: {
          title: "Remove Duplicate Emails",
          goal: "Count how many unique emails exist in a list with duplicates.",
          instructions: [
            'Given emails = ["a@b.com", "c@d.com", "a@b.com", "e@f.com"]',
            "Use set(emails) to remove duplicates",
            "Print the count of unique emails using len()",
          ],
          hint: "Write unique = set(emails) and then print(len(unique)).",
          starterCode: `emails = ["a@b.com", "c@d.com", "a@b.com", "e@f.com"]
# Print number of unique emails
`,
          solutionCode: `emails = ["a@b.com", "c@d.com", "a@b.com", "e@f.com"]
unique = set(emails)
print(len(unique))`,
          requiredKeywords: ["set", "len"],
          testCases: [
            {
              id: "unique-emails",
              label: "Counts 3 unique emails",
              expectedOutput: "3",
            },
          ],
        },
        quizzes: [
          {
            id: "ch3-l4-q1",
            question: "What happens if you add a duplicate item to a Python set?",
            options: [
              "Python throws an error",
              "The set ignores the duplicate and keeps only one copy",
              "It keeps both copies in order",
              "It deletes the whole set",
            ],
            correctIndex: 1,
            explanation: "Sets only store unique items, so duplicates are automatically ignored.",
          },
          {
            id: "ch3-l4-q2",
            question: "What makes a tuple different from a list?",
            options: [
              "Tuples cannot hold numbers",
              "Tuples cannot be changed after creation",
              "Tuples have no length",
              "Tuples cannot be printed",
            ],
            correctIndex: 1,
            explanation: "Tuples are immutable (unchangeable), making them great for fixed pairs like coordinates.",
          },
        ],
      },
    ],
    project: {
      id: "proj-3",
      chapterId: "ch-3",
      title: "Daily Grocery & Budget Tracker",
      subtitle: "Track grocery items with prices in a dictionary, compute the total, and flag budget limits.",
      xpReward: 150,
      realWorldScenario:
        "You have a $25 grocery budget. Build a script that stores items and their prices in a dictionary, prints a receipt, totals the bill, and tells you whether you stayed within your budget.",
      steps: [
        "Store items and prices in a dictionary called cart.",
        "Loop through cart.items() to print each item and price.",
        "Use sum(cart.values()) to get the total cost.",
        "Use if/else to print whether you are under budget ($25) or over budget.",
      ],
      starterCode: `budget = 25.0
cart = {
    "Milk": 4.5,
    "Bread": 3.0,
    "Eggs": 5.5,
    "Coffee": 9.0
}

for item, price in cart.items():
    print(f"{item}: \${price:.2f}")

total = sum(cart.values())
print(f"Total: \${total:.2f}")

if total <= budget:
    print("Within budget!")
else:
    print("Over budget!")`,
      solutionCode: `budget = 25.0
cart = {
    "Milk": 4.5,
    "Bread": 3.0,
    "Eggs": 5.5,
    "Coffee": 9.0
}

for item, price in cart.items():
    print(f"{item}: \${price:.2f}")

total = sum(cart.values())
print(f"Total: \${total:.2f}")

if total <= budget:
    print("Within budget!")
else:
    print("Over budget!")`,
      testCases: [
        {
          id: "grocery-receipt",
          label: "Prints receipt, Total: $22.00, and Within budget!",
          expectedIncludes: ["Milk: $4.50", "Total: $22.00", "Within budget!"],
        },
      ],
    },
  },
  {
    id: "ch-4",
    number: 4,
    title: "Reusable Building Blocks",
    level: "Intermediate",
    description: "Write clean, reusable functions, master string formatting, and stop crashes with try/except.",
    lessons: [
      {
        id: "ch4-l1",
        chapterId: "ch-4",
        number: "4.1",
        title: "Functions with def",
        level: "Intermediate",
        durationMinutes: 6,
        xpReward: 80,
        summary: "Bundle steps into a named function so you can run them whenever you want.",
        realLifeAnalogy:
          "A function is like a coffee machine button. Once you set up how to brew a latte, pressing the button makes it happen in one tap.",
        simpleExplanation: [
          "Use def followed by a name and parentheses () to define a new function.",
          "Defining a function teaches Python what to do, but it does not run until you call it by name.",
          "You can call the same function as many times as you like.",
        ],
        exampleCode: `def say_welcome():
    print("Welcome back!")
    print("Let's write some code.")

say_welcome()
say_welcome()`,
        codeWalkthrough: [
          {
            line: "def say_welcome():",
            explanation: "Creates a reusable recipe called say_welcome.",
          },
          {
            line: '    print("Welcome back!")',
            explanation: "Indented lines belong inside the function and wait until the function is called.",
          },
          {
            line: "say_welcome()",
            explanation: "Calls the function so it runs both print lines.",
          },
        ],
        challenge: {
          title: "Create a Banner Function",
          goal: "Define a function named show_line() that prints a dashed line, then call it twice.",
          instructions: [
            'Define def show_line(): that prints "---"',
            "Call show_line() two times",
          ],
          hint: 'Write def show_line(): with print("---") indented inside, then call show_line() twice below.',
          starterCode: `# Define show_line below
`,
          solutionCode: `def show_line():
    print("---")

show_line()
show_line()`,
          requiredKeywords: ["def"],
          testCases: [
            {
              id: "banner-twice",
              label: "Prints --- twice",
              expectedOutput: "---\n---",
            },
          ],
        },
        quizzes: [
          {
            id: "ch4-l1-q1",
            question: "Which keyword creates a function in Python?",
            options: ["func", "def", "function", "create"],
            correctIndex: 1,
            explanation: "def stands for 'define' and starts every Python function.",
          },
          {
            id: "ch4-l1-q2",
            question: "What happens if you define a function but never call it?",
            options: [
              "Python runs it automatically once",
              "Python saves it, and the code inside never runs",
              "Python raises a SyntaxError",
              "It runs at the very end",
            ],
            correctIndex: 1,
            explanation: "Defining a function only prepares it. You must call it (like my_func()) to run it.",
          },
        ],
      },
      {
        id: "ch4-l2",
        chapterId: "ch-4",
        number: "4.2",
        title: "Parameters & return",
        level: "Intermediate",
        durationMinutes: 6,
        xpReward: 80,
        summary: "Send inputs into a function and return a computed answer back.",
        realLifeAnalogy:
          "Think of a toaster: bread goes in (parameter), and toast comes out (return value).",
        simpleExplanation: [
          "Put variable names inside def greet(name): so callers can pass data into your function.",
          "Use return to send an answer back to whoever called the function.",
          "print() only shows text on the screen; return hands a real value back so you can save it in a variable.",
        ],
        exampleCode: `def add_tax(price, rate=0.1):
    return price + price * rate

final_price = add_tax(50)
print(final_price)`,
        codeWalkthrough: [
          {
            line: "def add_tax(price, rate=0.1):",
            explanation: "Takes price and an optional rate (defaults to 0.1 if not provided).",
          },
          {
            line: "    return price + price * rate",
            explanation: "Computes the total and sends that number back to the caller.",
          },
          {
            line: "final_price = add_tax(50)",
            explanation: "Calls add_tax(50) and stores the returned 55.0 inside final_price.",
          },
        ],
        challenge: {
          title: "Rectangle Area Function",
          goal: "Write a function area(width, height) that returns width * height.",
          instructions: [
            "Define def area(width, height):",
            "Return width * height",
            "Print area(5, 4)",
          ],
          hint: "Inside def area(width, height): write return width * height. Then print(area(5, 4)).",
          starterCode: `def area(width, height):
    # Return the area
    pass

print(area(5, 4))`,
          solutionCode: `def area(width, height):
    return width * height

print(area(5, 4))`,
          requiredKeywords: ["def", "return"],
          testCases: [
            {
              id: "area-5-4",
              label: "area(5, 4) returns 20",
              expectedOutput: "20",
            },
            {
              id: "area-7-3",
              label: "area(7, 3) returns 21",
              testCode: "print(area(7, 3))",
              expectedIncludes: ["20", "21"],
            },
          ],
        },
        quizzes: [
          {
            id: "ch4-l2-q1",
            question: "What does return do in a function?",
            options: [
              "Restarts the function",
              "Sends a value back to the code that called the function",
              "Prints text to the console",
              "Exits the whole program",
            ],
            correctIndex: 1,
            explanation: "return exits the function and hands back a result that you can store or reuse.",
          },
          {
            id: "ch4-l2-q2",
            question: "What does def greet(name='Friend'): allow?",
            options: [
              "Calling greet() without any argument uses 'Friend'",
              "name can never be changed",
              "greet() requires two arguments",
              "It prints 'Friend' twice",
            ],
            correctIndex: 0,
            explanation: "A default parameter gives a backup value when the caller skips that argument.",
          },
        ],
      },
      {
        id: "ch4-l3",
        chapterId: "ch-4",
        number: "4.3",
        title: "String Mastery & Methods",
        level: "Intermediate",
        durationMinutes: 6,
        xpReward: 80,
        summary: "Clean messy user input, split sentences into words, and format text cleanly.",
        realLifeAnalogy:
          "String methods are like editing tools: trim extra spaces, fix uppercase letters, or split a full name into first and last.",
        simpleExplanation: [
          ".strip() removes extra spaces from the beginning and end of text.",
          ".lower() and .upper() change letter casing — super useful when comparing emails or names.",
          ".split() breaks a sentence into a list of words, and .join() glues a list back into one string.",
        ],
        exampleCode: `raw = "  Alice Johnson  "
clean = raw.strip().lower()
words = clean.split()
print(clean)
print(words)`,
        codeWalkthrough: [
          {
            line: 'raw = "  Alice Johnson  "',
            explanation: "Messy text with extra spaces and mixed capitalization.",
          },
          {
            line: "clean = raw.strip().lower()",
            explanation: "Removes outer spaces first, then makes every letter lowercase.",
          },
          {
            line: "words = clean.split()",
            explanation: 'Splits "alice johnson" at the space into ["alice", "johnson"].',
          },
        ],
        challenge: {
          title: "Clean & Count Words",
          goal: "Clean extra spaces from a sentence and print how many words it has.",
          instructions: [
            'Given text = "  Python is fun to learn  "',
            "Strip spaces and split into words",
            "Print the number of words using len()",
          ],
          hint: "words = text.strip().split() and then print(len(words)).",
          starterCode: `text = "  Python is fun to learn  "
# Count the words below
`,
          solutionCode: `text = "  Python is fun to learn  "
words = text.strip().split()
print(len(words))`,
          requiredKeywords: ["split"],
          testCases: [
            {
              id: "word-count-5",
              label: "Counts 5 words",
              expectedOutput: "5",
            },
          ],
        },
        quizzes: [
          {
            id: "ch4-l3-q1",
            question: 'What does "  hello  ".strip() return?',
            options: ['"  hello"', '"hello"', '"HELLO"', '["hello"]'],
            correctIndex: 1,
            explanation: ".strip() removes spaces from both the start and the end of a string.",
          },
          {
            id: "ch4-l3-q2",
            question: 'What does "a,b,c".split(",") produce?',
            options: ['"abc"', '["a", "b", "c"]', '("a", "b")', "3"],
            correctIndex: 1,
            explanation: '.split(",") cuts the string wherever a comma appears and returns a list.',
          },
        ],
      },
      {
        id: "ch4-l4",
        chapterId: "ch-4",
        number: "4.4",
        title: "Handling Mistakes with try/except",
        level: "Intermediate",
        durationMinutes: 6,
        xpReward: 80,
        summary: "Catch errors safely so bad user input or division by zero never crashes your app.",
        realLifeAnalogy:
          "try/except is like a safety net under a trapeze artist. If something slips, the net catches them gently instead of crashing.",
        simpleExplanation: [
          "Normally, dividing by zero or typing letters into int() crashes the program.",
          "Put risky code inside a try: block.",
          "Put your backup message or fix inside an except: block. It only runs if an error happened!",
        ],
        exampleCode: `try:
    num = int(input("Pick a number: "))
    print(100 / num)
except ValueError:
    print("Please type digits only.")
except ZeroDivisionError:
    print("Cannot divide by zero.")`,
        codeWalkthrough: [
          {
            line: "try:",
            explanation: "Tells Python: 'Watch closely while running these next lines.'",
          },
          {
            line: '    num = int(input("Pick a number: "))',
            explanation: "If the user types 'abc', Python jumps straight to except ValueError.",
          },
          {
            line: "    print(100 / num)",
            explanation: "If num is 0, Python jumps straight to except ZeroDivisionError.",
          },
        ],
        challenge: {
          title: "Safe Division Function",
          goal: "Write safe_divide(a, b) that returns a / b, or 'Cannot divide by zero' if b is 0.",
          instructions: [
            "Define def safe_divide(a, b):",
            "Use try/except ZeroDivisionError",
            'If b is 0, return "Cannot divide by zero"',
            "Test with print(safe_divide(10, 2)) and print(safe_divide(10, 0))",
          ],
          hint: 'Inside try: return a / b. Inside except ZeroDivisionError: return "Cannot divide by zero".',
          starterCode: `def safe_divide(a, b):
    # Use try / except ZeroDivisionError
    pass

print(safe_divide(10, 2))
print(safe_divide(10, 0))`,
          solutionCode: `def safe_divide(a, b):
    try:
        return a / b
    except ZeroDivisionError:
        return "Cannot divide by zero"

print(safe_divide(10, 2))
print(safe_divide(10, 0))`,
          requiredKeywords: ["try", "except"],
          testCases: [
            {
              id: "safe-div-test",
              label: "Handles both 10/2 and 10/0 cleanly",
              expectedOutput: "5.0\nCannot divide by zero",
            },
          ],
        },
        quizzes: [
          {
            id: "ch4-l4-q1",
            question: "When does the code inside except run?",
            options: [
              "Every single time",
              "Only when an error happens inside the try block",
              "Before the try block",
              "Only when there are no errors",
            ],
            correctIndex: 1,
            explanation: "If everything in try works fine, Python skips except completely. except runs only when an error occurs.",
          },
          {
            id: "ch4-l4-q2",
            question: "Which error happens when you run int('hello')?",
            options: ["ZeroDivisionError", "ValueError", "KeyError", "IndexError"],
            correctIndex: 1,
            explanation: "'hello' is a string, not a valid number value, so Python raises ValueError.",
          },
        ],
      },
    ],
    project: {
      id: "proj-4",
      chapterId: "ch-4",
      title: "Word & Reading-Time Analyzer",
      subtitle: "Build a clean text analyzer function that counts words, characters, and reading time.",
      xpReward: 160,
      realWorldScenario:
        "Blogs and writing apps show how many words an article has and how long it takes to read. Build an analyze_text(text) function that computes word count and finds the longest word.",
      steps: [
        "Define analyze_text(text) that strips and splits the text into words.",
        "Count total words with len(words).",
        "Find the longest word using max(words, key=len).",
        "Print the word count and longest word cleanly.",
      ],
      starterCode: `def analyze_text(text):
    words = text.strip().split()
    count = len(words)
    longest = max(words, key=len) if words else ""
    print(f"Words: {count}")
    print(f"Longest: {longest}")

sample = input("Paste a sentence: ")
analyze_text(sample)`,
      solutionCode: `def analyze_text(text):
    words = text.strip().split()
    count = len(words)
    longest = max(words, key=len) if words else ""
    print(f"Words: {count}")
    print(f"Longest: {longest}")

sample = input("Paste a sentence: ")
analyze_text(sample)`,
      testCases: [
        {
          id: "analyze-sentence",
          label: "Finds word count and longest word",
          inputs: ["Python programming is surprisingly friendly"],
          expectedIncludes: ["Words: 5", "Longest: surprisingly"],
        },
      ],
    },
  },
  {
    id: "ch-5",
    number: 5,
    title: "Advanced Python & OOP",
    level: "Advanced",
    description: "Level up with list comprehensions, lambdas, classes, objects, inheritance, and recursion.",
    lessons: [
      {
        id: "ch5-l1",
        chapterId: "ch-5",
        number: "5.1",
        title: "List Comprehensions & Lambdas",
        level: "Advanced",
        durationMinutes: 6,
        xpReward: 90,
        summary: "Create transformed lists in one readable line and write tiny anonymous lambda functions.",
        realLifeAnalogy:
          "A list comprehension is like a factory assembly line in one compact box: items enter on the right, get transformed on the left, and come out as a brand-new list.",
        simpleExplanation: [
          "Instead of writing 4 lines to build a new list, write [x * 2 for x in nums].",
          "You can also filter items at the end: [x for x in nums if x > 0].",
          "A lambda is a tiny one-line function with no name, like lambda x: x * 2, often used for sorting.",
        ],
        exampleCode: `nums = [1, 2, 3, 4, 5]
evens_squared = [n ** 2 for n in nums if n % 2 == 0]
print(evens_squared)`,
        codeWalkthrough: [
          {
            line: "nums = [1, 2, 3, 4, 5]",
            explanation: "Original list of 5 numbers.",
          },
          {
            line: "evens_squared = [n ** 2 for n in nums if n % 2 == 0]",
            explanation: "Keeps only even numbers (2, 4), squares each one, and builds [4, 16].",
          },
          {
            line: "print(evens_squared)",
            explanation: "Prints [4, 16].",
          },
        ],
        challenge: {
          title: "One-Line Price Discount",
          goal: "Use a list comprehension to take 10% off every price over 20.",
          instructions: [
            "Given prices = [10, 30, 50, 15]",
            "Use a list comprehension to keep prices > 20 and multiply each by 0.9",
            "Save in discounted and print(discounted)",
          ],
          hint: "Write discounted = [p * 0.9 for p in prices if p > 20].",
          starterCode: `prices = [10, 30, 50, 15]
# Build discounted list in one line
discounted = []
print(discounted)`,
          solutionCode: `prices = [10, 30, 50, 15]
discounted = [p * 0.9 for p in prices if p > 20]
print(discounted)`,
          requiredKeywords: ["for", "if"],
          testCases: [
            {
              id: "comp-discount",
              label: "Produces [27.0, 45.0]",
              expectedOutput: "[27.0, 45.0]",
            },
          ],
        },
        quizzes: [
          {
            id: "ch5-l1-q1",
            question: "What does [x + 1 for x in [10, 20]] produce?",
            options: ["[10, 20]", "[11, 21]", "31", "[1, 1]"],
            correctIndex: 1,
            explanation: "It adds 1 to each item in [10, 20], producing [11, 21].",
          },
          {
            id: "ch5-l1-q2",
            question: "When is a lambda function most useful?",
            options: [
              "When writing a 50-line program",
              "For a quick one-line helper function like a sort key",
              "To replace classes",
              "To handle try/except",
            ],
            correctIndex: 1,
            explanation: "Lambdas shine as short inline functions passed into sorted(), map(), or filter().",
          },
        ],
      },
      {
        id: "ch5-l2",
        chapterId: "ch-5",
        number: "5.2",
        title: "Classes & Objects (OOP)",
        level: "Advanced",
        durationMinutes: 7,
        xpReward: 100,
        summary: "Design your own custom blueprints (classes) to model real-world things like users, cars, or pets.",
        realLifeAnalogy:
          "A class is a cookie cutter. Each cookie you stamp out with it is an object — same shape, but each can have its own icing color!",
        simpleExplanation: [
          "Use class Name: to create a blueprint. Class names usually start with a capital letter.",
          "__init__(self, ...) runs automatically whenever you create a new object from that class.",
          "self refers to the specific object being created so it can save its own data like self.name = name.",
        ],
        exampleCode: `class Dog:
    def __init__(self, name):
        self.name = name

    def bark(self):
        print(f"{self.name} says Woof!")

pet = Dog("Buddy")
pet.bark()`,
        codeWalkthrough: [
          {
            line: "class Dog:",
            explanation: "Starts the blueprint for making Dog objects.",
          },
          {
            line: "    def __init__(self, name):",
            explanation: "The setup method that runs when you call Dog('Buddy').",
          },
          {
            line: "        self.name = name",
            explanation: "Saves the dog's name inside this specific Dog object.",
          },
          {
            line: "pet = Dog(\"Buddy\")",
            explanation: "Creates one real Dog object named Buddy and saves it in pet.",
          },
          {
            line: "pet.bark()",
            explanation: "Calls Buddy's bark method, printing Buddy says Woof!.",
          },
        ],
        challenge: {
          title: "Build a Book Class",
          goal: "Create a Book class with title and pages, plus a describe() method.",
          instructions: [
            "Define class Book with __init__(self, title, pages)",
            'Add describe(self) that prints: "<title> (<pages> pages)"',
            'Create b = Book("Python 101", 180) and call b.describe()',
          ],
          hint: 'Inside describe(self), write print(f"{self.title} ({self.pages} pages)").',
          starterCode: `class Book:
    def __init__(self, title, pages):
        self.title = title
        self.pages = pages

    def describe(self):
        # Print "<title> (<pages> pages)"
        pass

b = Book("Python 101", 180)
b.describe()`,
          solutionCode: `class Book:
    def __init__(self, title, pages):
        self.title = title
        self.pages = pages

    def describe(self):
        print(f"{self.title} ({self.pages} pages)")

b = Book("Python 101", 180)
b.describe()`,
          requiredKeywords: ["class", "__init__"],
          testCases: [
            {
              id: "book-describe",
              label: "Prints Python 101 (180 pages)",
              expectedOutput: "Python 101 (180 pages)",
            },
          ],
        },
        quizzes: [
          {
            id: "ch5-l2-q1",
            question: "When does __init__ run?",
            options: [
              "When you delete an object",
              "Automatically when you create a new object from a class",
              "Only if you call __init__ manually",
              "When a loop finishes",
            ],
            correctIndex: 1,
            explanation: "__init__ is the constructor — it sets up the object's starting attributes right when you create it.",
          },
          {
            id: "ch5-l2-q2",
            question: "What does self mean inside a class method?",
            options: [
              "The entire Python language",
              "The current object instance calling the method",
              "A random number",
              "The parent folder",
            ],
            correctIndex: 1,
            explanation: "self lets each object access its own stored attributes (like self.name) and methods.",
          },
        ],
      },
      {
        id: "ch5-l3",
        chapterId: "ch-5",
        number: "5.3",
        title: "Inheritance & super()",
        level: "Advanced",
        durationMinutes: 6,
        xpReward: 100,
        summary: "Create specialized classes that inherit features from a parent class without repeating code.",
        realLifeAnalogy:
          "An ElectricCar is a special kind of Car. It inherits wheels and steering from Car, and adds its own battery charge feature.",
        simpleExplanation: [
          "Write class ElectricCar(Car): to inherit everything from Car.",
          "Use super().__init__(...) to reuse the parent class's setup code.",
          "A child class can add new methods or replace (override) a parent method with its own version.",
        ],
        exampleCode: `class Animal:
    def __init__(self, name):
        self.name = name

    def speak(self):
        print(f"{self.name} makes a sound.")

class Cat(Animal):
    def speak(self):
        print(f"{self.name} says Meow!")

c = Cat("Luna")
c.speak()`,
        codeWalkthrough: [
          {
            line: "class Cat(Animal):",
            explanation: "Cat inherits __init__ from Animal so we don't have to rewrite self.name = name.",
          },
          {
            line: "    def speak(self):",
            explanation: "Overrides Animal's speak() with Cat's own meow behavior.",
          },
          {
            line: 'c = Cat("Luna")',
            explanation: "Uses Animal's __init__ automatically to set c.name to Luna.",
          },
        ],
        challenge: {
          title: "ElectricCar Subclass",
          goal: "Make ElectricCar inherit from Car and print its battery size.",
          instructions: [
            "Given class Car with brand",
            "Create class ElectricCar(Car) with __init__(self, brand, battery)",
            "Call super().__init__(brand) and save self.battery = battery",
            'Add info(self) printing "<brand> - <battery> kWh"',
          ],
          hint: "Call super().__init__(brand) on the first line inside ElectricCar.__init__.",
          starterCode: `class Car:
    def __init__(self, brand):
        self.brand = brand

class ElectricCar(Car):
    def __init__(self, brand, battery):
        # Call super().__init__ and save battery
        pass

    def info(self):
        print(f"{self.brand} - {self.battery} kWh")

ev = ElectricCar("Rivian", 135)
ev.info()`,
          solutionCode: `class Car:
    def __init__(self, brand):
        self.brand = brand

class ElectricCar(Car):
    def __init__(self, brand, battery):
        super().__init__(brand)
        self.battery = battery

    def info(self):
        print(f"{self.brand} - {self.battery} kWh")

ev = ElectricCar("Rivian", 135)
ev.info()`,
          requiredKeywords: ["super"],
          testCases: [
            {
              id: "ev-info",
              label: "Prints Rivian - 135 kWh",
              expectedOutput: "Rivian - 135 kWh",
            },
          ],
        },
        quizzes: [
          {
            id: "ch5-l3-q1",
            question: "What does class Dog(Animal): mean?",
            options: [
              "Animal inherits from Dog",
              "Dog inherits attributes and methods from Animal",
              "Dog deletes Animal",
              "Dog is a variable inside Animal",
            ],
            correctIndex: 1,
            explanation: "Putting Animal inside parentheses makes Dog a child class of Animal.",
          },
          {
            id: "ch5-l3-q2",
            question: "Why do we use super() inside a child class?",
            options: [
              "To run the code twice as fast",
              "To call methods or __init__ from the parent class",
              "To skip errors",
              "To turn a class into a list",
            ],
            correctIndex: 1,
            explanation: "super() lets the child class reuse the parent's constructor or methods.",
          },
        ],
      },
      {
        id: "ch5-l4",
        chapterId: "ch-5",
        number: "5.4",
        title: "Clean Algorithms & Recursion",
        level: "Advanced",
        durationMinutes: 7,
        xpReward: 100,
        summary: "Solve bigger problems by breaking them into smaller identical steps with recursion.",
        realLifeAnalogy:
          "Imagine opening nested Russian dolls. You open a doll, find a smaller doll inside, and repeat the exact same action until you hit the tiniest solid doll (the base case).",
        simpleExplanation: [
          "Recursion happens when a function calls itself on a smaller piece of the problem.",
          "Every recursive function MUST have a base case (a stopping rule) so it doesn't run forever.",
          "Factorial (5! = 5 * 4 * 3 * 2 * 1) is a classic example: factorial(n) = n * factorial(n - 1).",
        ],
        exampleCode: `def countdown(n):
    if n <= 0:
        print("Done!")
        return
    print(n)
    countdown(n - 1)

countdown(3)`,
        codeWalkthrough: [
          {
            line: "if n <= 0:",
            explanation: "The base case! When n reaches 0, we stop calling countdown.",
          },
          {
            line: "    countdown(n - 1)",
            explanation: "Calls the same function with a smaller number (3 -> 2 -> 1 -> 0).",
          },
        ],
        challenge: {
          title: "Recursive Factorial",
          goal: "Write factorial(n) using recursion so factorial(5) returns 120.",
          instructions: [
            "If n <= 1, return 1 (base case)",
            "Otherwise, return n * factorial(n - 1)",
            "Print factorial(5)",
          ],
          hint: "Check if n <= 1: return 1, else return n * factorial(n - 1).",
          starterCode: `def factorial(n):
    # Write base case and recursive step
    pass

print(factorial(5))`,
          solutionCode: `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

print(factorial(5))`,
          requiredKeywords: ["factorial("],
          testCases: [
            {
              id: "fact-5",
              label: "factorial(5) returns 120",
              expectedOutput: "120",
            },
            {
              id: "fact-4",
              label: "factorial(4) returns 24",
              testCode: "print(factorial(4))",
              expectedIncludes: ["120", "24"],
            },
          ],
        },
        quizzes: [
          {
            id: "ch5-l4-q1",
            question: "What happens if a recursive function has NO base case?",
            options: [
              "It returns 0 automatically",
              "It keeps calling itself until it hits an error/limit",
              "It runs once and stops",
              "It converts to a for loop",
            ],
            correctIndex: 1,
            explanation: "Without a stopping condition (base case), recursion never ends.",
          },
          {
            id: "ch5-l4-q2",
            question: "In factorial(n), what is the base case?",
            options: ["n == 100", "n <= 1 returning 1", "n * 2", "print(n)"],
            correctIndex: 1,
            explanation: "Since 1! and 0! both equal 1, stopping when n <= 1 ends the recursion cleanly.",
          },
        ],
      },
    ],
    project: {
      id: "proj-5",
      chapterId: "ch-5",
      title: "Mini Bank Account System (OOP)",
      subtitle: "Build a real BankAccount class with deposits, safe withdrawals, and balance checks.",
      xpReward: 200,
      realWorldScenario:
        "Put everything you learned together! Build a BankAccount blueprint that tracks an owner's balance, allows deposits, refuses overdrafts safely, and prints a clean summary.",
      steps: [
        "Create class BankAccount with owner and starting balance (default 0).",
        "Add deposit(self, amount) to increase balance.",
        "Add withdraw(self, amount) that prevents taking more than the balance.",
        "Add __str__(self) or summary() to display the owner and balance.",
      ],
      starterCode: `class BankAccount:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount
        print(f"Deposited \${amount}. Balance: \${self.balance}")

    def withdraw(self, amount):
        if amount > self.balance:
            print("Not enough funds!")
        else:
            self.balance -= amount
            print(f"Withdrew \${amount}. Balance: \${self.balance}")

acct = BankAccount("Jordan", 100)
acct.deposit(50)
acct.withdraw(40)
acct.withdraw(500)`,
      solutionCode: `class BankAccount:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount
        print(f"Deposited \${amount}. Balance: \${self.balance}")

    def withdraw(self, amount):
        if amount > self.balance:
            print("Not enough funds!")
        else:
            self.balance -= amount
            print(f"Withdrew \${amount}. Balance: \${self.balance}")

acct = BankAccount("Jordan", 100)
acct.deposit(50)
acct.withdraw(40)
acct.withdraw(500)`,
      testCases: [
        {
          id: "bank-flow",
          label: "Handles deposit, valid withdrawal, and overdraft protection",
          expectedOutput:
            "Deposited $50. Balance: $150\nWithdrew $40. Balance: $110\nNot enough funds!",
        },
      ],
    },
  },
];

export const ALL_LESSONS: Lesson[] = CURRICULUM.flatMap((ch) => ch.lessons);
export const ALL_PROJECTS: MiniProject[] = CURRICULUM.map((ch) => ch.project);

export function getLessonById(id: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === id);
}

export function getProjectById(id: string): MiniProject | undefined {
  return ALL_PROJECTS.find((p) => p.id === id);
}

export function getChapterForLesson(lessonId: string): Chapter | undefined {
  return CURRICULUM.find((ch) => ch.lessons.some((l) => l.id === lessonId));
}
