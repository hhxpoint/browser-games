extends Node
## Screen shake effect controller

var intensity: float = 0.0
var duration: float = 0.0
var timer: float = 0.0

func _process(delta: float) -> void:
	if timer > 0:
		timer -= delta
		var shake := intensity * (timer / duration) if duration > 0 else 0
		get_tree().root.content_scale_factor = 1.0 + shake * 0.01
	else:
		get_tree().root.content_scale_factor = 1.0

static func shake(dur: float, force: float) -> void:
	var instance := Engine.get_main_loop().root.get_node_or_null("ScreenShake")
	if instance:
		instance._start_shake(dur, force)

func _start_shake(dur: float, force: float) -> void:
	duration = dur
	intensity = force
	timer = duration
