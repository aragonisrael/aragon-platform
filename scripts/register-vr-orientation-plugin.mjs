import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const configPath = resolve('ios/App/App/capacitor.config.json')
const pluginName = 'VrOrientationPlugin'

const config = JSON.parse(readFileSync(configPath, 'utf8'))
const list = Array.isArray(config.packageClassList) ? config.packageClassList : []

if (!list.includes(pluginName)) {
  list.push(pluginName)
  config.packageClassList = list
  writeFileSync(configPath, `${JSON.stringify(config, null, '\t')}\n`)
  console.log(`Registered ${pluginName} in ${configPath}`)
} else {
  console.log(`${pluginName} already registered`)
}
