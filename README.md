# FlashChat ⚡

A real-time chat application where you can talk to anyone without creating an account.

## What is FlashChat?

FlashChat is a quick and easy way to chat with other people online. No sign up. No passwords. Just type your name and start chatting!

## Features

- **Instant Chat** - Send and receive messages in real-time
- **No Login Required** - Just enter your name and start chatting
- **See Online Users** - View how many people are chatting and who they are
- **Typing Indicator** - See when someone is typing a message
- **Emoji Support** - Use 50+ emojis in your messages
- **Date Separators** - Messages are organized by date
- **Auto-resizing Chat Box** - Text box grows as you type more
- **Beautiful Dark Design** - Modern and easy to look at

## How to Use

1. **Open the app** in your web browser
2. **Enter your name** in the text box
3. **Click "Join the Chat"** button
4. **Start typing** your messages
5. **Click send** or press Enter to send
6. **Use emoji button** to add fun emojis to your messages
7. **Click Leave** when you want to exit

## Technologies Used

- **Frontend**: HTML, CSS, JavaScript
- **Database**: Firebase Realtime Database
- **Styling**: Tailwind CSS + Custom CSS

## Features Explained

### Real-Time Messaging
- Messages appear instantly for everyone in the chat
- No need to refresh the page

### Online Users
- See a list of people currently chatting
- Each user gets a unique colored pill with their name
- Green dot shows who is online

### Typing Indicator
- When someone starts typing, everyone sees "X is typing..."
- Stops showing after 2.5 seconds of no activity

### Emoji Picker
- Click the 😊 button to open emoji menu
- Choose from 50 fun emojis
- Emojis appear in your message

### Message Grouping
- Messages from the same person appear together in bubbles
- Different colors for your messages (purple) and others (gray)
- Shows sender name and time for each message

## File Structure

```
├── index.html      - Main webpage layout
├── app.js          - JavaScript logic and Firebase connection
└── style.css       - Design and styling
```

## Installation

No installation needed! Just:
1. Clone or download this repo
2. Open `index.html` in your browser
3. Start chatting!

## How It Works

1. **Join**: Enter your name → you get a unique user ID
2. **Connect**: App connects to Firebase database
3. **Chat**: Type message and send → saved to database → appears for everyone
4. **Presence**: Your name shows in the online users list
5. **Typing**: While typing, your status is sent → others see indicator
6. **Leave**: Click Leave → your name disappears from users list

## Built By

**BeginnerAman** - Learning and building cool projects!

## License

Free to use for anyone! 🎉
