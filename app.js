const express = require('express')
const fs = require('fs')
const path = require('path')
require('dotenv').config()

const app = express()
const PORT = process.env.PORT || 3000
const API_KEY = process.env.API_KEY

app.use(express.json())

const dataPath = path.join(__dirname, 'data', 'tasks.json')

const readTasks = () => {
  try {
    const data = fs.readFileSync(dataPath, 'utf-8')
    return data ? JSON.parse(data) : []
  } catch (err) {
    return []
  }
}

const writeTasks = (tasks) => {
  fs.writeFileSync(dataPath, JSON.stringify(tasks, null, 2))
}

const authMiddleware = (req, res) => {
  const apiKey = req.header('X-API-KEY')

  if (!apiKey) {
    return res.status(401).json({ message: 'API key missing' })
  }

  if (apiKey !== API_KEY) {
    return res.status(403).json({ message: 'Invalid API key' })
  }
}


app.get('/tasks', (req, res) => {
  const tasks = readTasks()
  res.status(200).json(tasks)
})

app.get('/tasks/:id', (req, res) => {
  const tasks = readTasks()
  const task = tasks.find(t => t.id === req.params.id)

  if (!task) {
    return res.status(404).json({ message: 'Task not found' })
  }

  res.status(200).json(task)
})

app.post('/tasks', (req, res) => {
  const authError = authMiddleware(req, res)
  if (authError) return

  const { title, description } = req.body

  if (!title || !description) {
    return res.status(400).json({ message: 'Title and description are required' })
  }

  const tasks = readTasks()

  const newTask = {
    id: Date.now().toString(),
    title,
    description,
    completed: false,
    createdAt: new Date().toISOString()
  }

  tasks.push(newTask)
  writeTasks(tasks)

  res.status(201).json(newTask)
})

app.patch('/tasks/:id', (req, res) => {
  const authError = authMiddleware(req, res)
  if (authError) return

  const { completed } = req.body
  const tasks = readTasks()
  const task = tasks.find(t => t.id === req.params.id)

  if (!task) {
    return res.status(404).json({ message: 'Task not found' })
  }

  if (typeof completed !== 'boolean') {
    return res.status(400).json({ message: 'Completed must be boolean' })
  }

  task.completed = completed
  writeTasks(tasks)

  res.status(200).json(task)
})

app.delete('/tasks/:id', (req, res) => {
  const authError = authMiddleware(req, res)
  if (authError) return

  const tasks = readTasks()
  const index = tasks.findIndex(t => t.id === req.params.id)

  if (index === -1) {
    return res.status(404).json({ message: 'Task not found' })
  }

  const deletedTask = tasks.splice(index, 1)
  writeTasks(tasks)

  res.status(200).json(deletedTask[0])
})

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
